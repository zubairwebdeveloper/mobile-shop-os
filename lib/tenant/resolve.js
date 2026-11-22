// Pure tenant resolution (koi server/Firebase import nahi). Host header -> kya hai?
//   - PLATFORM_ROOT_DOMAIN set nahi  => "default": purana single-shop mode (NEXT_PUBLIC_TENANT_ID).
//   - host == root / www.root         => "platform": SaaS landing, signup, platform admin.
//   - host == <slug>.root             => "slug": tenant subdomain.
//   - koi aur host                    => "custom": tenant ka apna domain (tenantDomains lookup).

export const RESERVED_SLUGS = new Set([
  "www", "app", "api", "admin", "platform", "saas", "dashboard", "login", "signup", "register", "auth", "static",
  "assets", "cdn", "mail", "smtp", "ftp", "support", "help", "docs", "blog", "status", "billing", "shop", "store",
  "test", "demo", "staging", "dev", "root", "system", "null", "undefined",
]);

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/; // 3-30, lowercase, hyphen beech mein

export const isValidSlug = (s) => typeof s === "string" && SLUG_RE.test(s) && !s.includes("--") && !RESERVED_SLUGS.has(s);

// "Shop.Example.com:3000" -> "shop.example.com"; garbage -> "".
export function normalizeHost(raw) {
  if (typeof raw !== "string") return "";
  const h = raw.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  return /^[a-z0-9.-]{1,253}$/.test(h) && !h.startsWith(".") && !h.includes("..") ? h : "";
}

export function resolveHost(rawHost, rootDomain, defaultTenantId) {
  const root = normalizeHost(rootDomain ?? "");
  if (!root) return { kind: "default", tenantId: defaultTenantId };
  const host = normalizeHost(rawHost);
  if (!host) return { kind: "unknown" };
  if (host === root || host === `www.${root}`) return { kind: "platform" };
  if (host.endsWith(`.${root}`)) {
    const slug = host.slice(0, -(root.length + 1));
    return isValidSlug(slug) ? { kind: "slug", slug, host } : { kind: "unknown" };
  }
  return { kind: "custom", host };
}

// Custom domain jo kisi tenant ko di ja sakti hai (root domain/subdomain/IP/localhost nahi).
export function isAllowedCustomDomain(raw, rootDomain) {
  const host = normalizeHost(raw);
  const root = normalizeHost(rootDomain ?? "");
  if (!host || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return false;
  if (/^\d+(\.\d+){3}$/.test(host)) return false;
  if (root && (host === root || host.endsWith(`.${root}`))) return false;
  return !/(^|\.)localhost$/.test(host);
}
