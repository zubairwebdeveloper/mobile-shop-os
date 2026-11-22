import "server-only";
import { randomBytes } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { toIso } from "@/lib/orders/order-view";
import { effectivePermissions } from "@/lib/auth/rbac";
import { AdminDataError } from "@/lib/admin/errors";
import { currentPlan } from "@/lib/tenant/context";
import { withinLimit } from "@/lib/saas/plans";

const need = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured, so changes cannot be saved.");
};
const iso = (v) => (v ? toIso(v) : null);

export async function listStaff() {
  const db = await tdb();
  const col = (n) => db.collection(n);
  if (!isAdminConfigured) return [];
  const snap = await col("staff").where("tenantId", "==", db.id).get();
  return snap.docs
    .map((d) => {
      const s = d.data();
      return {
        uid: d.id, email: s.email ?? "", displayName: s.displayName ?? "", role: s.role, active: s.active === true,
        permissions: effectivePermissions(s.role, s.permissions), custom: Array.isArray(s.permissions), createdAt: iso(s.createdAt),
      };
    })
    .sort((a, b) => a.email.localeCompare(b.email));
}

export async function listAuditLogs(limit = 100) {
  const db = await tdb();
  if (!isAdminConfigured) return [];
  const snap = await db.collection("auditLogs").where("tenantId", "==", db.id).orderBy("createdAt", "desc").limit(limit).get();
  return snap.docs.map((d) => {
    const a = d.data();
    return { id: d.id, actorEmail: a.actorEmail, role: a.role, action: a.action, target: a.target, ok: a.ok !== false, note: a.note ?? "", createdAt: iso(a.createdAt) };
  });
}

// Naya staff: Firebase user random password ke saath (kisi ko dikhaya nahi jata) + password-reset link,
// jo SUPER_ADMIN staff ko bhejta hai. SUPER_ADMIN is raste se kabhi nahi banta.
export async function createStaff({ email, displayName, role, permissions }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const auth = getAdminAuth();
  // Plan limit: active staff ki tadaad.
  const plan = await currentPlan();
  const active = (await col("staff").where("tenantId", "==", db.id).get()).docs.filter((d) => d.data().active === true).length;
  if (!withinLimit(plan, "staff", active)) throw new AdminDataError("PLAN_LIMIT", `Your ${plan.name} plan allows ${plan.limits.staff} staff accounts. Upgrade to add more.`);
  let user;
  let provisioned = false;
  try {
    user = await auth.getUserByEmail(email);
  } catch {
    user = await auth.createUser({ email, displayName, password: randomBytes(24).toString("base64url"), emailVerified: false });
    provisioned = true;
  }
  const existing = await col("staff").doc(user.uid).get();
  if (existing.exists) throw new AdminDataError("EXISTS", "This person is already on the staff.");
  await col("staff").doc(user.uid).set({
    tenantId: db.id, email, displayName, role, active: true, provisioned,
    ...(permissions ? { permissions } : {}),
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  // Password-reset link sirf bilkul naye account ke liye: mojooda account (customer/dusri shop ka staff)
  // ka password koi aur tenant reset nahi kar sakta; woh apne purane password se login karta hai.
  const resetLink = provisioned ? await auth.generatePasswordResetLink(email) : null;
  return { uid: user.uid, resetLink, existingAccount: !provisioned };
}

// Last active SUPER_ADMIN ko disable/demote nahi kar sakte; apne aap ko bhi nahi.
async function guardTarget(uid, actor) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  const snap = await col("staff").doc(uid).get();
  if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Staff member not found.");
  const s = snap.data();
  if (uid === actor.uid) throw new AdminDataError("SELF", "You cannot change your own access.");
  if (s.role === "SUPER_ADMIN") throw new AdminDataError("PROTECTED", "A super admin can only be changed by running the super-admin script.");
  return s;
}

export async function updateStaffAccess({ uid, role, permissions }, actor) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  await guardTarget(uid, actor);
  await col("staff").doc(uid).update({
    role,
    // permissions undefined => role defaults par wapas.
    permissions: permissions ?? FieldValue.delete(),
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function setStaffActive({ uid, active }, actor) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  await guardTarget(uid, actor);
  // Sirf is tenant ka staff record: global Firebase account ko disable/revoke nahi karte (wo doosre shops ka
  // customer/staff bhi ho sakta hai). Har request staff doc dobara padhta hai, isliye access foran band.
  await col("staff").doc(uid).update({ active, sessionsValidAfter: Math.floor(Date.now() / 1000) * 1000, updatedAt: FieldValue.serverTimestamp() });
}

export async function newResetLink({ uid }, actor) {
  need();
  const s = await guardTarget(uid, actor);
  if (s.provisioned !== true) throw new AdminDataError("NOT_PROVISIONED", "This person already had an account, so their password cannot be reset from here.");
  return { resetLink: await getAdminAuth().generatePasswordResetLink(s.email) };
}
