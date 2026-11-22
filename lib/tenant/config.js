// Tenant config (server aur client dono). NEXT_PUBLIC_* ko seedha likhna zaroori hai (build time inline).
export const DEFAULT_TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "zubair-mobile";
// Khali = purana single-shop mode. Set (e.g. "zubairshop.com", dev mein "localhost") = multi-tenant SaaS mode.
export const PLATFORM_ROOT_DOMAIN = process.env.PLATFORM_ROOT_DOMAIN || process.env.NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN || "";
export const isMultiTenant = Boolean(PLATFORM_ROOT_DOMAIN);
