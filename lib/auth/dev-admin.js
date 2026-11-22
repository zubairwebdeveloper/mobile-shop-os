import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// =====================================================================================
// TEMPORARY DEV-ONLY ADMIN (Phase 05).
//  - Sirf development mein chalta hai: NODE_ENV === "production" par hamesha band.
//  - Credentials sirf server env se: TEMP_ADMIN_ENABLED, TEMP_ADMIN_EMAIL, TEMP_ADMIN_PASSWORD.
//  - Koi hardcoded email/password nahi, aur browser (NEXT_PUBLIC_) mein kuch nahi jata.
//  - Ye permanent SUPER_ADMIN / RBAC nahi hai; woh Phase 09 mein is ki jagah lega.
// =====================================================================================

export const ADMIN_COOKIE = "zm_dev_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 ghante

const env = () => ({
  enabled: process.env.TEMP_ADMIN_ENABLED === "true",
  email: (process.env.TEMP_ADMIN_EMAIL ?? "").trim().toLowerCase(),
  password: process.env.TEMP_ADMIN_PASSWORD ?? "",
  secret: process.env.TEMP_ADMIN_SESSION_SECRET ?? "",
});

export function isTempAdminAllowed() {
  if (process.env.NODE_ENV === "production") return false;
  const e = env();
  return e.enabled && e.email.length > 3 && e.password.length >= 8;
}

const sha = (s) => createHash("sha256").update(s).digest();
const safeEqual = (a, b) => timingSafeEqual(sha(String(a)), sha(String(b)));

// Dono fields hamesha compare hote hain taake timing se pata na chale ke email sahi tha.
export function verifyTempAdminCredentials(email, password) {
  if (!isTempAdminAllowed()) return false;
  const e = env();
  const emailOk = safeEqual(String(email ?? "").trim().toLowerCase(), e.email);
  const passOk = safeEqual(String(password ?? ""), e.password);
  return emailOk && passOk;
}

function signingKey() {
  const e = env();
  // Alag secret na ho to credentials se derive hota hai (password badalte hi purani sessions invalid).
  return e.secret.length >= 32 ? e.secret : sha(`zm-dev-admin:${e.email}:${e.password}`).toString("hex");
}

const b64 = (s) => Buffer.from(s).toString("base64url");
const sign = (payload) => createHmac("sha256", signingKey()).update(payload).digest("base64url");

export function createSessionToken(now = Date.now()) {
  const payload = b64(JSON.stringify({ sub: "dev-admin", exp: Math.floor(now / 1000) + SESSION_TTL_SECONDS }));
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token, now = Date.now()) {
  if (!isTempAdminAllowed() || typeof token !== "string") return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.sub !== "dev-admin" || typeof data.exp !== "number" || data.exp * 1000 < now) return null;
    return data;
  } catch {
    return null;
  }
}

export async function startDevAdminSession() {
  (await cookies()).set(ADMIN_COOKIE, createSessionToken(), {
    httpOnly: true,
    sameSite: "strict",
    secure: false, // sirf dev (production mein feature band hai)
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endDevAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function getDevAdminSession() {
  return verifySessionToken((await cookies()).get(ADMIN_COOKIE)?.value);
}

// Page/layout guard: login nahi to /admin/login par bhejta hai.
export async function requireDevAdminPage() {
  const session = await getDevAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

// Server action / API guard: har mutation khud verify karta hai (layout guard par bharosa nahi).
export async function requireDevAdminAction() {
  const session = await getDevAdminSession();
  if (!session) throw new Error("UNAUTHORIZED");
  return session;
}
