import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { DEFAULT_TENANT_ID, PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import { TenantError } from "@/lib/tenant/errors";
import { isValidSlug, resolveHost } from "@/lib/tenant/resolve";
import { SHOP_HEADER, shopBase } from "@/lib/tenant/path-mode";
import { effectivePlan } from "@/lib/saas/plans";
import { findTenantByHost, getTenant } from "@/services/server/tenants";

// Request ka context: {kind:"tenant", tenant} | {kind:"platform"} | {kind:"none"}.
// Sirf Host header se (client ka bheja hua koi "x-tenant" header kabhi nahi manta).
export const currentContext = cache(async () => {
  const h = await headers();
  await connection(); // tenant cache Date.now() use karta hai: request-time hona chahiye (Next 16)
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const r = resolveHost(host, PLATFORM_ROOT_DOMAIN, DEFAULT_TENANT_ID);
  if (r.kind === "platform") {
    // Path-based shop (/shop/<slug>): header sirf proxy set karta hai (client ka header proxy hata deta hai) aur sirf platform host par maana jata hai.
    const slug = h.get(SHOP_HEADER);
    if (!slug || !isValidSlug(slug)) return { kind: "platform" };
    const tenant = await getTenant(slug);
    return tenant ? { kind: "tenant", tenant, plan: effectivePlan(tenant), base: shopBase(slug) } : { kind: "none", pathMode: true };
  }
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
