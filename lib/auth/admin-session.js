import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getAdminAuth, isAdminConfigured } from "@/lib/firebase/admin";
import { currentPlan } from "@/lib/tenant/context";
import { tdb } from "@/lib/tenant/db";
import { planAllows } from "@/lib/saas/plans";
import { can, effectivePermissions, isRole } from "@/lib/auth/rbac";

// =====================================================================================
// Permanent admin session (Phase 09). Temporary dev admin hata diya gaya hai.
//  - Login: client Firebase Auth sign-in -> ID token -> server verify -> staff/{uid} check ->
//    Firebase session cookie (httpOnly, SameSite=Strict, Secure in production, 8h).
//  - Har request: cookie revoke-check ke saath verify + staff doc dobara padhta hai, isliye
//    disable/role change foran lagu hota hai.
// =====================================================================================

export const SESSION_MAX_AGE_S = 60 * 60 * 8;
const isProd = () => process.env.NODE_ENV === "production";
// __Host- prefix: Secure + path=/ + koi Domain nahi (sirf production mein, kyunke dev http hai).
export const sessionCookieName = () => (isProd() ? "__Host-zm_admin" : "zm_admin");

export class AuthError extends Error {
  constructor(code, message) {
    super(message ?? code);
    this.name = "AuthError";
    this.code = code; // UNAUTHORIZED | FORBIDDEN
  }
}

export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "strict",
  secure: isProd(),
  path: "/",
  maxAge: SESSION_MAX_AGE_S,
});

// Plan ke hisab se features: plan mein na ho to us feature ki permission session se nikal di jati hai.
const FEATURE_PERMISSIONS = { "ai.use": "ai", "reports.view": "reports" };

// staff doc -> session. Sirf is tenant ka active staff, valid role, aur (agar cookie se aaya) logout/disable ke baad
// jari nahi hui session (sessionsValidAfter).
export async function loadStaff(uid, decoded) {
  const db = await tdb();
  const snap = await db.collection("staff").doc(uid).get();
  if (!snap.exists) return null;
  const s = snap.data();
  if (s.tenantId !== db.id || s.active !== true || !isRole(s.role)) return null;
  if (decoded && typeof s.sessionsValidAfter === "number" && (decoded.iat ?? 0) * 1000 < s.sessionsValidAfter) return null;
  const plan = await currentPlan();
  const permissions = effectivePermissions(s.role, s.permissions).filter((p) => !FEATURE_PERMISSIONS[p] || planAllows(plan, FEATURE_PERMISSIONS[p]));
  return { uid, tenantId: db.id, email: s.email ?? "", displayName: s.displayName ?? "", role: s.role, permissions };
}

// Cookie -> session (ya null). React cache: ek request mein ek hi baar Firebase call.
export const getAdminSession = cache(async () => {
  if (!isAdminConfigured) return null;
  const value = (await cookies()).get(sessionCookieName())?.value;
  if (!value) return null;
  await connection(); // verify Date.now() use karta hai: request-time hona chahiye (Next 16)
  try {
    const decoded = await getAdminAuth().verifySessionCookie(value, true);
    return await loadStaff(decoded.uid, decoded);
  } catch {
    return null;
  }
});

// Page guard: login nahi -> /admin/login; permission nahi -> 404 (route ka wujood nahi batata).
export async function requireAdminPage(permission) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (permission && !can(session, permission)) notFound();
  return session;
}

// Server action / API guard: har mutation khud verify karta hai.
export async function requireAdminAction(permission) {
  const session = await getAdminSession();
  if (!session) throw new AuthError("UNAUTHORIZED");
  if (permission && !can(session, permission)) throw new AuthError("FORBIDDEN");
  return session;
}
