"use server";

import { runAdminAction } from "@/lib/admin/run-action";
import { appearanceSchema, brandingSchema, installmentsSchema, paymentsSchema } from "@/lib/validations/tenant";
import { updateTenantAppearance, updateTenantBranding, updateTenantInstallments, updateTenantPayments } from "@/services/server/tenants";

export async function saveBrandingAction(input) {
  const parsed = brandingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  return runAdminAction("settings.manage", "settings.branding", (s) => updateTenantBranding(s.tenantId, parsed.data), { name: parsed.data.name });
}

export async function savePaymentsAction(input) {
  const parsed = paymentsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  return runAdminAction("settings.manage", "settings.payments", (s) => updateTenantPayments(s.tenantId, parsed.data), { name: "payments" });
}

export async function saveAppearanceAction(input) {
  const parsed = appearanceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  return runAdminAction("settings.manage", "settings.appearance", (s) => updateTenantAppearance(s.tenantId, parsed.data), { theme: parsed.data.theme });
}

export async function saveInstallmentsAction(input) {
  const parsed = installmentsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  return runAdminAction("settings.manage", "settings.installments", (s) => updateTenantInstallments(s.tenantId, parsed.data), { enabled: parsed.data.enabled });
}
