"use server";

import { headers } from "next/headers";
import { rateLimit } from "@/lib/api/rate-limit";
import { writeAudit } from "@/lib/admin/audit";
import { createAdminSession, destroyAdminSession } from "@/lib/auth/admin-login";
import { getAdminSession } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { sessionExchangeSchema } from "@/lib/validations/staff";

// Client Firebase se sign-in karta hai; yahan sirf fresh ID token session cookie mein badalta hai.
// Jawab hamesha ek jaisa ("Invalid credentials or no access") taake pata na chale kaun staff hai.
const DENIED = { ok: false, error: "Sign-in failed. Check your email and password, or ask the owner for access." };

export async function exchangeSessionAction(input) {
  if (!isAdminConfigured) return { ok: false, error: "The admin backend is not configured." };
  const parsed = sessionExchangeSchema.safeParse(input);
  if (!parsed.success) return DENIED;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = rateLimit(`admin-login:${ip}`, { limit: 8, windowMs: 5 * 60_000 });
  if (!limit.ok) return { ok: false, error: `Too many attempts. Try again in ${limit.retryAfter}s.` };

  const res = await createAdminSession(parsed.data.idToken);
  if (!res.ok) {
    await writeAudit({ session: null, action: "admin.login", ok: false, note: res.reason });
    return DENIED;
  }
  await writeAudit({ session: res.staff, action: "admin.login" });
  return { ok: true };
}

export async function logoutAction() {
  const session = await getAdminSession();
  await destroyAdminSession(session);
  if (session) await writeAudit({ session, action: "admin.logout" });
  return { ok: true };
}
