import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getAdminAuth, isAdminConfigured } from "@/lib/firebase/admin";
import { currentContext } from "@/lib/tenant/context";
import { listPlatformAdmin } from "@/services/server/tenants";

// Platform (SaaS owner) session: alag cookie, sirf platform host par, aur platformAdmins/{uid} ka active doc zaroori.
// Shop staff ka session yahan kabhi kaam nahi karta (aur platform admin ka shop admin mein nahi).
export const PLATFORM_SESSION_MAX_AGE_S = 60 * 60 * 4;
const isProd = () => process.env.NODE_ENV === "production";
export const platformCookieName = () => (isProd() ? "__Host-zm_platform" : "zm_platform");
export const platformCookieOptions = () => ({ httpOnly: true, sameSite: "strict", secure: isProd(), path: "/", maxAge: PLATFORM_SESSION_MAX_AGE_S });

// Sirf platform host. Shop ya unknown host par 404.
export async function requirePlatformHost() {
  if ((await currentContext()).kind !== "platform") notFound();
}

export const getPlatformSession = cache(async () => {
  if (!isAdminConfigured) return null;
  if ((await currentContext()).kind !== "platform") return null;
  const value = (await cookies()).get(platformCookieName())?.value;
  if (!value) return null;
  // Firebase verify Date.now() use karta hai: Next 16 mein ise request-time (dynamic) hona chahiye.
  await connection();
  try {
    const decoded = await getAdminAuth().verifySessionCookie(value, true);
    return await listPlatformAdmin(decoded.uid);
  } catch {
    return null;
  }
});

export async function requirePlatformPage() {
  await requirePlatformHost();
  const s = await getPlatformSession();
  if (!s) redirect("/login");
  return s;
}

export async function requirePlatformAction() {
  const s = await getPlatformSession();
  if (!s) throw new Error("UNAUTHORIZED");
  return s;
}

// Fresh ID token -> platform admin check -> session cookie.
export async function createPlatformSession(idToken) {
  const auth = getAdminAuth();
  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch (e) {
    console.warn("[platform-login] denied: token invalid:", e?.code ?? e?.message);
    return false;
  }
  if (Date.now() / 1000 - decoded.auth_time > 5 * 60) {
    console.warn("[platform-login] denied: sign-in is older than 5 minutes");
    return false;
  }
  if (!(await listPlatformAdmin(decoded.uid))) {
    // Sirf server terminal mein (user ko generic message): is uid/email ke liye platformAdmins doc nahi / active nahi.
    console.warn(`[platform-login] denied: no active platformAdmins/${decoded.uid} (${decoded.email}). Run: node scripts/create-platform-admin.mjs ${decoded.email}`);
    return false;
  }
  const cookie = await auth.createSessionCookie(idToken, { expiresIn: PLATFORM_SESSION_MAX_AGE_S * 1000 });
  (await cookies()).set(platformCookieName(), cookie, platformCookieOptions());
  return true;
}

export async function destroyPlatformSession() {
  (await cookies()).delete(platformCookieName());
}
