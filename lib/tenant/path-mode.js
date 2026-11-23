import { isValidSlug } from "@/lib/tenant/resolve";

// Path-based storefront (free Vercel, koi custom/wildcard domain nahi): https://<platform>/shop/<slug>/...
// Pure helpers (proxy aur tests dono use karte hain). Header sirf proxy set karta hai; client ka bheja hua header hamesha hata diya jata hai.
export const SHOP_HEADER = "x-zm-shop";
export const SHOP_COOKIE = "zm_shop";
const BLOCKED_FIRST = new Set(["saas", "platform"]); // platform ke andruni pages shop path se kabhi nahi khulte

export const shopBase = (slug) => `/shop/${slug}`;

// "/shop/irfan-mobile/cart" -> { slug: "irfan-mobile", rest: "/cart" }; slug invalid/reserved ho to null.
export function parseShopPath(pathname) {
  const m = /^\/shop\/([a-z0-9-]+)(\/.*)?$/.exec(String(pathname ?? ""));
  return m && isValidSlug(m[1]) ? { slug: m[1], rest: m[2] ?? "" } : null;
}

// Shop path ke baad ka hissa -> app ka andruni route. null = allowed nahi.
export function mapShopRest(rest) {
  let r = String(rest ?? "").replace(/\/+$/, "");
  if (r === "") return "/";
  if (r === "/products") return "/shop";
  if (r.startsWith("/products/")) r = `/product/${r.slice("/products/".length)}`;
  const first = r.split("/")[1];
  if (BLOCKED_FIRST.has(first) || r.includes("..")) return null;
  return r;
}

// Platform ke apne public paths: inka matlab shop ke andar kuch aur hai, isliye cookie se shop nahi banta.
const PLATFORM_PATHS = new Set(["/", "/signup", "/login", "/platform"]);
export const isPlatformOwnPath = (p) => PLATFORM_PATHS.has(p) || p.startsWith("/platform/") || p === "/saas" || p.startsWith("/saas/");

export const withBase = (base, path) => (path === "/" ? base || "/" : `${base ?? ""}${path}`);
