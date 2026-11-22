import "server-only";
import { AdminDataError } from "@/lib/admin/errors";
import { getAdminDb, isAdminConfigured } from "@/lib/firebase/admin";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { toIso } from "@/lib/orders/order-view";
import { PLANS, effectivePlan, monthKey } from "@/lib/saas/plans";
import { PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import { __clearTenantCache, listTenants } from "@/services/server/tenants";

// Platform owner ka data management: overview, shop detail, billing ledger, export, delete, activity log.
// Sab kuch Admin SDK se; shops ka apna data tenants/<id>/<collection> mein hai.
const db = () => getAdminDb();
const need = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "The platform backend is not configured.");
};
export const TENANT_COLLECTIONS = [
  "users", "carts", "wishlists", "products", "inventory", "reviews", "orders", "warranties", "repairs", "tickets", "tradeIns",
  "notifications", "coupons", "faqs", "posts", "staff", "auditLogs", "suppliers", "purchases", "devices", "stockMovements", "orderCosts", "meta",
];
const DAY = 86_400_000;

async function countOf(query) {
  if (typeof query.count === "function") return (await query.count().get()).data().count;
  return (await query.get()).size;
}
const sub = (id, name) => db().collection("tenants").doc(id).collection(name);

async function usageFor(t) {
  const key = monthKey();
  const [products, orders, staff, reviews, usage] = await Promise.all([
    countOf(sub(t.id, "products")),
    countOf(sub(t.id, "orders")),
    countOf(sub(t.id, "staff")),
    countOf(sub(t.id, "reviews")),
    sub(t.id, "meta").doc(`usage_${key}`).get(),
  ]);
  return { products, orders, staff, reviews, ordersThisMonth: usage.exists ? (usage.data().orders ?? 0) : 0 };
}

const planInfo = (t, now) => {
  const p = effectivePlan(t, now);
  return { effectiveId: p.id, trial: !!p.trial, expired: !!p.expired, daysLeft: p.daysLeft ?? null, active: p.active, limits: p.limits };
};

export async function platformOverview() {
  if (!isAdminConfigured) return { totals: null, shops: [] };
  const now = Date.now();
  const tenants = await listTenants();
  const shops = await Promise.all(
    tenants.map(async (t) => ({ ...t, plan_: planInfo(t, now), usage: await usageFor(t).catch(() => ({ products: 0, orders: 0, staff: 0, reviews: 0, ordersThisMonth: 0 })) })),
  );
  const t = {
    shops: shops.length,
    trial: shops.filter((s) => s.status === "trial" && !s.plan_.expired).length,
    active: shops.filter((s) => s.status === "active").length,
    suspended: shops.filter((s) => s.status === "suspended").length,
    expired: shops.filter((s) => s.plan_.expired).length,
    endingSoon: shops.filter((s) => s.status === "trial" && s.plan_.trial && s.plan_.daysLeft <= 3).length,
    new7: shops.filter((s) => s.createdAt && now - Date.parse(s.createdAt) <= 7 * DAY).length,
    new30: shops.filter((s) => s.createdAt && now - Date.parse(s.createdAt) <= 30 * DAY).length,
    // Sirf wo shops jo abhi asal mein paid plan par (expire nahi hue) - manual billing ka andaza.
    mrr: shops.filter((s) => s.status === "active" && !s.plan_.expired && PLANS[s.plan]?.pricePkr > 0).reduce((n, s) => n + PLANS[s.plan].pricePkr, 0),
    ordersThisMonth: shops.reduce((n, s) => n + s.usage.ordersThisMonth, 0),
    products: shops.reduce((n, s) => n + s.usage.products, 0),
  };
  return { totals: t, shops };
}

export async function getTenantDetail(id) {
  need();
  const snap = await db().collection("tenants").doc(id).get();
  if (!snap.exists) return null;
  const d = snap.data();
  const [tenants, staffSnap, paySnap] = await Promise.all([
    listTenants().then((l) => l.find((x) => x.id === id)),
    sub(id, "staff").get(),
    db().collection("tenantPayments").where("tenantId", "==", id).get(),
  ]);
  const t = tenants;
  return {
    tenant: { ...t, branding: d.branding ?? {}, ownerUid: d.ownerUid ?? null },
    plan_: planInfo(t, Date.now()),
    usage: await usageFor(t),
    staff: staffSnap.docs.map((s) => ({ uid: s.id, email: s.data().email ?? "", displayName: s.data().displayName ?? "", role: s.data().role ?? "", active: s.data().active !== false })),
    payments: paySnap.docs
      .map((p) => ({ id: p.id, ...p.data(), createdAt: p.data().createdAt ? toIso(p.data().createdAt) : null }))
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
  };
}

export async function updateTenantProfile(data) {
  need();
  const ref = db().collection("tenants").doc(data.tenantId);
  const snap = await ref.get();
  if (!snap.exists) throw new AdminDataError("NOT_FOUND", "Shop not found.");
  const b = snap.data().branding ?? {};
  await ref.update({
    name: data.name,
    ownerEmail: data.ownerEmail,
    branding: {
      ...b,
      name: data.name,
      shortName: b.shortName && b.name !== data.name ? data.name : (b.shortName ?? data.name),
      whatsapp: data.whatsapp,
      contact: { phone: data.phone, email: data.contactEmail, address: data.address },
    },
    updatedAt: FieldValue.serverTimestamp(),
  });
  __clearTenantCache();
}

export async function extendTrial({ tenantId, days }) {
  need();
  const ref = db().collection("tenants").doc(tenantId);
  const snap = await ref.get();
  if (!snap.exists) throw new AdminDataError("NOT_FOUND", "Shop not found.");
  const cur = snap.data().trialEndsAt ? Date.parse(toIso(snap.data().trialEndsAt)) : 0;
  const base = Math.max(Date.now(), cur);
  await ref.update({ status: "trial", trialEndsAt: Timestamp.fromDate(new Date(base + days * DAY)), updatedAt: FieldValue.serverTimestamp() });
  __clearTenantCache();
}

// Manual payment ledger + paidUntil extend (billing abhi manual hai).
export async function recordPayment({ tenantId, plan, months, amount, method, note }, adminEmail) {
  need();
  const ref = db().collection("tenants").doc(tenantId);
  const snap = await ref.get();
  if (!snap.exists) throw new AdminDataError("NOT_FOUND", "Shop not found.");
  const d = snap.data();
  const cur = d.paidUntil ? Date.parse(toIso(d.paidUntil)) : 0;
  const base = d.plan === plan && cur > Date.now() ? cur : Date.now();
  const paidUntil = Timestamp.fromDate(new Date(base + months * 30 * DAY));
  await db().collection("tenantPayments").add({ tenantId, plan, months, amount, method, note, recordedBy: adminEmail, createdAt: FieldValue.serverTimestamp() });
  await ref.update({ plan, status: "active", paidUntil, updatedAt: FieldValue.serverTimestamp() });
  __clearTenantCache();
}

export async function removeTenantDomain({ tenantId, domain }) {
  need();
  const dRef = db().collection("tenantDomains").doc(domain);
  const snap = await dRef.get();
  if (!snap.exists || snap.data().tenantId !== tenantId) throw new AdminDataError("NOT_FOUND", "Domain not found for this shop.");
  if (snap.data().kind !== "custom") throw new AdminDataError("PROTECTED", "The shop's own address cannot be removed.");
  await dRef.delete();
  await db().collection("tenants").doc(tenantId).update({ domains: FieldValue.arrayRemove(domain), updatedAt: FieldValue.serverTimestamp() });
  __clearTenantCache();
}

const plain = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && typeof x === "object" && typeof x.toDate === "function" ? x.toDate().toISOString() : x)));

// Poore shop ka data JSON mein (backup / handover). Har collection max 5000 docs.
export async function exportTenant(tenantId) {
  need();
  const snap = await db().collection("tenants").doc(tenantId).get();
  if (!snap.exists) throw new AdminDataError("NOT_FOUND", "Shop not found.");
  const out = { exportedAt: new Date().toISOString(), tenant: { id: tenantId, ...plain(snap.data()) }, collections: {} };
  for (const name of TENANT_COLLECTIONS) {
    const docs = await sub(tenantId, name).get();
    out.collections[name] = docs.docs.slice(0, 5000).map((d) => ({ id: d.id, ...plain(d.data()) }));
  }
  return JSON.stringify(out);
}

// Shop hamesha ke liye delete: sab collections, domains, tenant doc. Payments ledger (hisaab) rakha jata hai.
// Firebase Auth accounts delete nahi hote (log doosri shops ke staff bhi ho sakte hain).
export async function deleteTenant({ tenantId, confirm }) {
  need();
  if (confirm !== tenantId) throw new AdminDataError("CONFIRM", "Type the shop address exactly to confirm.");
  const ref = db().collection("tenants").doc(tenantId);
  if (!(await ref.get()).exists) throw new AdminDataError("NOT_FOUND", "Shop not found.");
  await ref.update({ status: "suspended", updatedAt: FieldValue.serverTimestamp() }); // pehle band
  __clearTenantCache();
  for (const name of TENANT_COLLECTIONS) {
    const docs = await sub(tenantId, name).get();
    for (let i = 0; i < docs.docs.length; i += 400) {
      const batch = db().batch();
      for (const d of docs.docs.slice(i, i + 400)) batch.delete(d.ref ?? sub(tenantId, name).doc(d.id));
      await batch.commit();
    }
  }
  const domains = await db().collection("tenantDomains").where("tenantId", "==", tenantId).get();
  await Promise.all(domains.docs.map((d) => db().collection("tenantDomains").doc(d.id).delete()));
  await ref.delete();
  __clearTenantCache();
}

// ---- Platform activity log ------------------------------------------------------------------
export async function writePlatformAudit({ admin, action, target, ok = true, note = "" }) {
  if (!isAdminConfigured) return;
  try {
    await db().collection("platformAuditLogs").add({ by: admin?.email ?? "", uid: admin?.uid ?? "", action, target: target ?? "", ok, note, at: FieldValue.serverTimestamp() });
  } catch (e) {
    console.error("[platform-audit] failed", e?.message);
  }
}

export async function listPlatformAudit(limit = 100) {
  if (!isAdminConfigured) return [];
  const snap = await db().collection("platformAuditLogs").get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data(), at: d.data().at ? toIso(d.data().at) : null }))
    .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    .slice(0, limit);
}

export const platformRoot = () => PLATFORM_ROOT_DOMAIN;
