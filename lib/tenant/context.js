import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { DEFAULT_TENANT_ID, PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import { TenantError } from "@/lib/tenant/errors";
import { resolveHost } from "@/lib/tenant/resolve";
import { effectivePlan } from "@/lib/saas/plans";
import { findTenantByHost, getTenant } from "@/services/server/tenants";

// Request ka context: {kind:"tenant", tenant} | {kind:"platform"} | {kind:"none"}.
// Sirf Host header se (client ka bheja hua koi "x-tenant" header kabhi nahi manta).
export const currentContext = cache(async () => {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const r = resolveHost(host, PLATFORM_ROOT_DOMAIN, DEFAULT_TENANT_ID);
  if (r.kind === "platform") return { kind: "platform" };
  if (r.kind === "unknown") return { kind: "none" };
  const tenant = r.kind === "default" ? await getTenant(r.tenantId, { legacy: true }) : await findTenantByHost(r.host);
  return tenant ? { kind: "tenant", tenant, plan: effectivePlan(tenant) } : { kind: "none" };
});

// Tenant chahiye (storefront/admin/API). Platform host ya unknown host par error.
export async function currentTenant({ allowSuspended = false } = {}) {
  const ctx = await currentContext();
  if (ctx.kind !== "tenant") throw new TenantError("NO_TENANT", "This address is not connected to a shop.");
  if (!allowSuspended && ctx.tenant.status === "suspended") throw new TenantError("SUSPENDED", "This shop is temporarily unavailable.");
  return ctx.tenant;
}

export const currentTenantId = async () => (await currentTenant()).id;
export const currentPlan = async () => {
  const ctx = await currentContext();
  if (ctx.kind !== "tenant") throw new TenantError("NO_TENANT");
  return ctx.plan;
};

export { TenantError };
