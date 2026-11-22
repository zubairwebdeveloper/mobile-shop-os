"use server";

import { headers } from "next/headers";
import { rateLimit } from "@/lib/api/rate-limit";
import { AdminDataError } from "@/lib/admin/errors";
import { createPlatformSession, destroyPlatformSession, requirePlatformAction, requirePlatformHost } from "@/lib/auth/platform-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import {
  platformLoginSchema, signupSchema, tenantDeleteSchema, tenantDomainRemoveSchema, tenantDomainSchema, tenantIdSchema, tenantPaymentSchema,
  tenantPlanSchema, tenantProfileSchema, tenantStatusSchema, tenantTrialSchema,
} from "@/lib/validations/tenant";
import { deleteTenant, exportTenant, extendTrial, recordPayment, removeTenantDomain, updateTenantProfile, writePlatformAudit } from "@/services/server/platform-data";
import { addTenantDomain, createTenant, setTenantPlan, setTenantStatus } from "@/services/server/tenants";

const clientIp = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
const fail = (error) => ({ ok: false, error });

export async function signupAction(input) {
  await requirePlatformHost();
  if (!isAdminConfigured || !PLATFORM_ROOT_DOMAIN) return fail("Signup is not available right now.");
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form and try again.");
  const limit = rateLimit(`signup:${await clientIp()}`, { limit: 5, windowMs: 60 * 60_000 });
  if (!limit.ok) return fail(`Too many attempts. Try again in ${limit.retryAfter}s.`);
  try {
    const { tenantId, host } = await createTenant(parsed.data);
    return { ok: true, tenantId, host };
  } catch (e) {
    if (e instanceof AdminDataError) return fail(e.message);
    return fail("Could not create the shop. Please try again.");
  }
}

export async function platformLoginAction(input) {
  await requirePlatformHost();
  const DENIED = fail("Sign-in failed. Check your details.");
  if (!isAdminConfigured) return fail("The platform backend is not configured.");
  const parsed = platformLoginSchema.safeParse(input);
  if (!parsed.success) return DENIED;
  const limit = rateLimit(`platform-login:${await clientIp()}`, { limit: 6, windowMs: 5 * 60_000 });
  if (!limit.ok) return fail(`Too many attempts. Try again in ${limit.retryAfter}s.`);
  return (await createPlatformSession(parsed.data.idToken)) ? { ok: true } : DENIED;
}

export async function platformLogoutAction() {
  await requirePlatformHost();
  await destroyPlatformSession();
  return { ok: true };
}

// Platform admin ke har change ka audit (platformAuditLogs) likha jata hai.
async function platformMutation(schema, input, fn, action = "platform.change") {
  await requirePlatformHost();
  let admin;
  try {
    admin = await requirePlatformAction();
  } catch {
    return fail("Sign in again.");
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input.");
  const target = parsed.data.tenantId ?? parsed.data.slug ?? "";
  try {
    const data = await fn(parsed.data, admin);
    await writePlatformAudit({ admin, action, target });
    return { ok: true, data: data ?? null };
  } catch (e) {
    await writePlatformAudit({ admin, action, target, ok: false, note: e instanceof AdminDataError ? e.code : "error" });
    return fail(e instanceof AdminDataError ? e.message : "Something went wrong.");
  }
}

export const setStatusAction = async (input) => platformMutation(tenantStatusSchema, input, setTenantStatus, "shop.status");
export const setPlanAction = async (input) => platformMutation(tenantPlanSchema, input, setTenantPlan, "shop.plan");
export const addDomainAction = async (input) => platformMutation(tenantDomainSchema, input, addTenantDomain, "shop.domain.add");
export const removeDomainAction = async (input) => platformMutation(tenantDomainRemoveSchema, input, removeTenantDomain, "shop.domain.remove");
export const updateProfileAction = async (input) => platformMutation(tenantProfileSchema, input, updateTenantProfile, "shop.profile");
export const extendTrialAction = async (input) => platformMutation(tenantTrialSchema, input, extendTrial, "shop.trial.extend");
export const recordPaymentAction = async (input) => platformMutation(tenantPaymentSchema, input, (d, admin) => recordPayment(d, admin.email), "shop.payment");
export const exportShopAction = async (input) => platformMutation(tenantIdSchema, input, (d) => exportTenant(d.tenantId), "shop.export");
export const deleteShopAction = async (input) => platformMutation(tenantDeleteSchema, input, deleteTenant, "shop.delete");

// Platform admin shop banata hai (owner ke liye password khud set karta hai). Signup jaisi hi validation.
export const createShopAction = async (input) =>
  platformMutation(signupSchema, input, async (d) => {
    if (!isAdminConfigured || !PLATFORM_ROOT_DOMAIN) throw new AdminDataError("NOT_MULTI_TENANT", "Multi-tenant mode is not enabled.");
    const { tenantId, host } = await createTenant(d);
    return { tenantId, host };
  }, "shop.create");
