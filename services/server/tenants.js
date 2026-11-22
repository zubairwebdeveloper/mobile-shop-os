import "server-only";
import { getAdminAuth, getAdminDb, isAdminConfigured } from "@/lib/firebase/admin";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { DEFAULT_TENANT_ID, PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import { isAllowedCustomDomain, isValidSlug, normalizeHost } from "@/lib/tenant/resolve";
import { PLAN_IDS, TENANT_STATUSES, TRIAL_DAYS, monthKey } from "@/lib/saas/plans";
import { toIso } from "@/lib/orders/order-view";
import { SITE } from "@/lib/constants/site";
import { AdminDataError } from "@/lib/admin/errors";

// Platform-level data (sirf Admin SDK): tenants/{id}, tenantDomains/{host}, platformAdmins/{uid}.
const root = () => getAdminDb();
const TTL_MS = 15_000; // platform admin ke badlav (suspend/plan) ~15s mein lagu
const cacheById = new Map();
const cacheByHost = new Map();
export const __clearTenantCache = () => {
  cacheById.clear();
  cacheByHost.clear();
};

const fresh = (e) => e && Date.now() - e.at < TTL_MS;

function shape(id, d) {
  return {
    id,
    name: d.name ?? id,
    slug: d.slug ?? id,
    status: d.status ?? "active",
    plan: d.plan ?? "starter",
    trialEndsAt: d.trialEndsAt ? toIso(d.trialEndsAt) : null,
    paidUntil: d.paidUntil ? toIso(d.paidUntil) : null,
    ownerEmail: d.ownerEmail ?? "",
    domains: Array.isArray(d.domains) ? d.domains : [],
    branding: d.branding ?? {},
    payments: d.payments ?? {},
    installments: d.installments ?? {},
    createdAt: d.createdAt ? toIso(d.createdAt) : null,
  };
}

// Purane single-shop install ka tenant doc na ho to default tenant "pro/active" maana jata hai (koi limit nahi).
const legacyTenant = (id) => ({
  id, name: SITE.name, slug: id, status: "active", plan: "pro", trialEndsAt: null, paidUntil: null, ownerEmail: "", domains: [],
  branding: {}, payments: {}, installments: {}, createdAt: null, legacy: true,
});

export async function getTenant(id, { legacy = false } = {}) {
  if (!id) return null;
  const hit = cacheById.get(id);
  if (fresh(hit)) return hit.value;
  let value = null;
  if (isAdminConfigured) {
    try {
      const snap = await root().collection("tenants").doc(id).get();
      if (snap.exists) value = shape(id, snap.data());
    } catch (e) {
      console.error("[tenants] read failed", e?.message);
    }
  }
  if (!value && legacy && id === DEFAULT_TENANT_ID) value = legacyTenant(id);
  cacheById.set(id, { at: Date.now(), value });
  return value;
}

export async function findTenantByHost(host) {
  const h = normalizeHost(host);
  if (!h || !isAdminConfigured) return null;
  const hit = cacheByHost.get(h);
  if (fresh(hit)) return hit.value;
  let value = null;
  try {
    const snap = await root().collection("tenantDomains").doc(h).get();
    if (snap.exists) value = await getTenant(snap.data().tenantId);
  } catch (e) {
    console.error("[tenants] host lookup failed", e?.message);
  }
  cacheByHost.set(h, { at: Date.now(), value });
  return value;
}

export const tenantHost = (slug) => `${slug}.${normalizeHost(PLATFORM_ROOT_DOMAIN)}`;

// ---- Signup -----------------------------------------------------------------------------------
// Naya tenant + owner (SUPER_ADMIN) + subdomain. Slug tenant id hai (badalta nahi).
export async function createTenant({ shopName, slug, ownerName, ownerEmail, password }) {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "The platform backend is not configured.");
  if (!PLATFORM_ROOT_DOMAIN) throw new AdminDataError("NOT_MULTI_TENANT", "Multi-tenant mode is not enabled.");
  if (!isValidSlug(slug)) throw new AdminDataError("BAD_SLUG", "Choose a different shop address (3-30 letters, numbers, hyphens).");

  const db = root();
  const auth = getAdminAuth();
  const host = tenantHost(slug);
  const tRef = db.collection("tenants").doc(slug);
  const dRef = db.collection("tenantDomains").doc(host);

  const [t, d] = await Promise.all([tRef.get(), dRef.get()]);
  if (t.exists || d.exists) throw new AdminDataError("SLUG_TAKEN", "That shop address is already taken.");
  try {
    await auth.getUserByEmail(ownerEmail);
    throw new AdminDataError("EMAIL_EXISTS", "This email already has an account. Use a different email for the shop owner.");
  } catch (e) {
    if (e instanceof AdminDataError) throw e;
  }

  const user = await auth.createUser({ email: ownerEmail, password, displayName: ownerName, emailVerified: false });
  try {
    const trialEndsAt = Timestamp.fromDate(new Date(Date.now() + TRIAL_DAYS * 86_400_000));
    await db.runTransaction(async (tx) => {
      const [t2, d2] = await Promise.all([tx.get(tRef), tx.get(dRef)]);
      if (t2.exists || d2.exists) throw new AdminDataError("SLUG_TAKEN", "That shop address is already taken.");
      tx.set(tRef, {
        name: shopName, slug, status: "trial", plan: "growth", trialEndsAt, ownerUid: user.uid, ownerEmail,
        domains: [], branding: { name: shopName, shortName: shopName },
        createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
      tx.set(dRef, { tenantId: slug, kind: "subdomain", createdAt: FieldValue.serverTimestamp() });
      tx.set(tRef.collection("staff").doc(user.uid), {
        tenantId: slug, email: ownerEmail, displayName: ownerName, role: "SUPER_ADMIN", active: true,
        createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
    });
  } catch (e) {
    await auth.deleteUser(user.uid).catch(() => {}); // half-created account na bache
    throw e;
  }
  return { tenantId: slug, host };
}

// ---- Platform admin operations ------------------------------------------------------------------
export async function listTenants() {
  if (!isAdminConfigured) return [];
  const snap = await root().collection("tenants").get();
  return snap.docs.map((d) => shape(d.id, d.data())).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

async function mustTenant(id) {
  const snap = await root().collection("tenants").doc(id).get();
  if (!snap.exists) throw new AdminDataError("NOT_FOUND", "Shop not found.");
  return snap;
}

export async function setTenantStatus({ tenantId, status }) {
  if (!TENANT_STATUSES.includes(status)) throw new AdminDataError("BAD_STATUS", "Invalid status.");
  await mustTenant(tenantId);
  await root().collection("tenants").doc(tenantId).update({ status, updatedAt: FieldValue.serverTimestamp() });
  __clearTenantCache();
}

export async function setTenantPlan({ tenantId, plan, paidUntil }) {
  if (!PLAN_IDS.includes(plan)) throw new AdminDataError("BAD_PLAN", "Invalid plan.");
  await mustTenant(tenantId);
  await root().collection("tenants").doc(tenantId).update({
    plan, status: "active", paidUntil: paidUntil ? Timestamp.fromDate(new Date(paidUntil)) : FieldValue.delete(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  __clearTenantCache();
}

export async function addTenantDomain({ tenantId, domain }) {
  const host = normalizeHost(domain);
  if (!isAllowedCustomDomain(host, PLATFORM_ROOT_DOMAIN)) throw new AdminDataError("BAD_DOMAIN", "That domain cannot be used.");
  await mustTenant(tenantId);
  const dRef = root().collection("tenantDomains").doc(host);
  if ((await dRef.get()).exists) throw new AdminDataError("DOMAIN_TAKEN", "That domain is already connected to a shop.");
  await dRef.set({ tenantId, kind: "custom", createdAt: FieldValue.serverTimestamp() });
  await root().collection("tenants").doc(tenantId).update({ domains: FieldValue.arrayUnion(host), updatedAt: FieldValue.serverTimestamp() });
  __clearTenantCache();
}

export async function listPlatformAdmin(uid) {
  if (!isAdminConfigured || !uid) return null;
  const snap = await root().collection("platformAdmins").doc(uid).get();
  return snap.exists && snap.data().active === true ? { uid, email: snap.data().email ?? "" } : null;
}

// Shop owner ki branding: tenants/<id>.branding. Legacy (tenant doc na ho) mein doc "pro/active" ke saath banta hai
// taake pehli save se shop downgrade na ho.
export async function updateTenantBranding(tenantId, b) {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured.");
  const ref = root().collection("tenants").doc(tenantId);
  const branding = {
    name: b.name, shortName: b.shortName, tagline: b.tagline, description: b.description, whatsapp: b.whatsapp, logo: b.logo,
    contact: { phone: b.phone, email: b.email, address: b.address },
  };
  const snap = await ref.get();
  if (snap.exists) await ref.update({ branding: { ...(snap.data().branding ?? {}), ...branding }, updatedAt: FieldValue.serverTimestamp() });
  else {
    await ref.set({
      name: b.name, slug: tenantId, status: "active", plan: "pro", legacy: true, branding, domains: [],
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
  }
  __clearTenantCache();
}

// Plan + is mahine ka usage (settings page).
export async function tenantUsage(tenantId) {
  if (!isAdminConfigured) return { staff: 0, ordersThisMonth: 0 };
  const ref = root().collection("tenants").doc(tenantId);
  const [staff, usage] = await Promise.all([
    ref.collection("staff").get().then((s) => s.docs.filter((d) => d.data().active === true).length).catch(() => 0),
    ref.collection("meta").doc(`usage_${monthKey()}`).get(),
  ]);
  return { staff, ordersThisMonth: usage.exists ? (usage.data().orders ?? 0) : 0 };
}

// Payment methods (storefront checkout par dikhte hain). Legacy mode mein tenant doc banti hai (pro/active).
export async function updateTenantPayments(tenantId, payments) {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured.");
  const ref = root().collection("tenants").doc(tenantId);
  const snap = await ref.get();
  if (snap.exists) await ref.update({ payments, updatedAt: FieldValue.serverTimestamp() });
  else {
    await ref.set({
      name: SITE.name, slug: tenantId, status: "active", plan: "pro", legacy: true, branding: {}, payments, domains: [],
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
  }
  __clearTenantCache();
}

// Storefront look: announcement bar + brand color. Baqi branding fields ko nahi chhedta.
export async function updateTenantAppearance(tenantId, { announcement, theme }) {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured.");
  const ref = root().collection("tenants").doc(tenantId);
  const snap = await ref.get();
  if (snap.exists) await ref.update({ branding: { ...(snap.data().branding ?? {}), announcement, theme }, updatedAt: FieldValue.serverTimestamp() });
  else {
    await ref.set({
      name: SITE.name, slug: tenantId, status: "active", plan: "pro", legacy: true, branding: { announcement, theme }, payments: {}, domains: [],
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
  }
  __clearTenantCache();
}

// Installment calculator settings (product page par dikhta hai).
export async function updateTenantInstallments(tenantId, installments) {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured.");
  const ref = root().collection("tenants").doc(tenantId);
  const snap = await ref.get();
  if (snap.exists) await ref.update({ installments, updatedAt: FieldValue.serverTimestamp() });
  else {
    await ref.set({
      name: SITE.name, slug: tenantId, status: "active", plan: "pro", legacy: true, branding: {}, payments: {}, installments, domains: [],
      createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
  }
  __clearTenantCache();
}
