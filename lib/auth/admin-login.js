import "server-only";
import { cookies } from "next/headers";
import { getAdminAuth } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { SESSION_MAX_AGE_S, cookieOptions, loadStaff, sessionCookieName } from "@/lib/auth/admin-session";

// Fresh sign-in ke bagair session nahi banta (purana/churaya hua token kaam nahi karega).
const MAX_TOKEN_AGE_S = 5 * 60;

// ID token -> staff check -> session cookie. Returns {ok, staff} ya {ok:false, reason}.
export async function createAdminSession(idToken) {
  const auth = getAdminAuth();
  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch {
    return { ok: false, reason: "INVALID_TOKEN" };
  }
  if (Date.now() / 1000 - decoded.auth_time > MAX_TOKEN_AGE_S) return { ok: false, reason: "STALE" };
  const staff = await loadStaff(decoded.uid);
  if (!staff) return { ok: false, reason: "NOT_STAFF" };

  const cookie = await auth.createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_S * 1000 });
  (await cookies()).set(sessionCookieName(), cookie, cookieOptions());
  return { ok: true, staff };
}

export async function destroyAdminSession(session) {
  (await cookies()).delete(sessionCookieName());
  // Server-side logout: sirf is shop ki purani sessions invalid (global Firebase account ya doosre shops ko nahi chheda).
  if (session?.uid) {
    const db = await tdb();
    await db.collection("staff").doc(session.uid).update({ sessionsValidAfter: Math.floor(Date.now() / 1000) * 1000 }).catch(() => {});
  }
}
