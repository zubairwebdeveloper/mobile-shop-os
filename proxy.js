import { NextResponse } from "next/server";
import { DEFAULT_TENANT_ID, PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import { isPlatformOwnPath, mapShopRest, parseShopPath, shopBase, SHOP_COOKIE, SHOP_HEADER } from "@/lib/tenant/path-mode";
import { isValidSlug, resolveHost } from "@/lib/tenant/resolve";

// Next 16 "proxy" (pehle middleware). Yahan sirf sasti checks hain; asal verification (revocation,
// staff doc, permission) layout/actions/API mein hoti hai (defense in depth).
const SESSION_COOKIES = ["__Host-zm_admin", "zm_admin"];
const PLATFORM_COOKIES = ["__Host-zm_platform", "zm_platform"];
// Platform host (SaaS landing/signup/owner panel) ke public URL -> app/saas ke andar ke pages.
const PLATFORM_ROUTES = { "/": "/saas", "/signup": "/saas/signup", "/login": "/saas/login", "/platform": "/saas/platform" };
const notFound = () => withHeaders(new NextResponse("Not found", { status: 404 }), { admin: true });
const isProd = () => process.env.NODE_ENV === "production";

function withHeaders(res, { admin }) {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  if (process.env.NODE_ENV === "production") res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  if (admin) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
  }
  return res;
}

const isAdminPath = (p) => p === "/admin" || p.startsWith("/admin/");
const isAdminApiPath = (p) => p.startsWith("/api/ai/admin/") || p.startsWith("/api/admin/");

export function proxy(request) {
  const { pathname } = request.nextUrl;

  // Client ka bheja hua shop header kabhi nahi manta: hamesha hata kar, zarurat ho to hum khud set karte hain.
  const reqHeaders = new Headers(request.headers);
  reqHeaders.delete(SHOP_HEADER);
  const pass = () => NextResponse.next({ request: { headers: reqHeaders } });

  // Host se (sirf Host header; koi client header nahi) decide hota hai ke platform hai ya shop.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const isPlatformHost = resolveHost(host, PLATFORM_ROOT_DOMAIN, DEFAULT_TENANT_ID).kind === "platform";
  if (pathname === "/saas" || pathname.startsWith("/saas/")) return notFound(); // sirf rewrite se, seedha kabhi nahi

  if (isPlatformHost) {
    // /platform, /platform/activity, /platform/shops/<id> bhi allowed (sab cookie ke peeche).
    const isPlatformPath = pathname === "/platform" || /^\/platform\/(activity|shops\/[a-z0-9-]{1,40})$/.test(pathname);

    // Path-based shop: /shop/<slug>/... (ya pehle visit se laga zm_shop cookie ke saath bina prefix wale shop paths).
    const sp = parseShopPath(pathname);
    const cookieSlug = request.cookies.get(SHOP_COOKIE)?.value;
    let slug = null;
    let effective = null;
    if (sp) {
      slug = sp.slug;
      effective = mapShopRest(sp.rest);
      if (effective === null) return notFound();
    } else if (!isPlatformPath && !isPlatformOwnPath(pathname) && isValidSlug(cookieSlug)) {
      slug = cookieSlug;
      effective = pathname;
    }
    if (slug) {
      const base = sp ? shopBase(slug) : "";
      const admin = isAdminPath(effective) || isAdminApiPath(effective);
      if (effective === "/saas" || effective.startsWith("/saas/")) return notFound();
      if (admin && effective !== "/admin/login" && !SESSION_COOKIES.some((n) => request.cookies.get(n)?.value)) {
        if (isAdminApiPath(effective)) return withHeaders(NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Admin sign-in required." } }, { status: 401 }), { admin: true });
        return withHeaders(NextResponse.redirect(new URL(`${base}/admin/login`, request.url)), { admin: true });
      }
      reqHeaders.set(SHOP_HEADER, slug);
      let res;
      if (sp) {
        const url = request.nextUrl.clone();
        url.pathname = effective;
        res = NextResponse.rewrite(url, { request: { headers: reqHeaders } });
        res.cookies.set(SHOP_COOKIE, slug, { path: "/", httpOnly: true, sameSite: "lax", secure: isProd(), maxAge: 60 * 60 * 24 });
      } else {
        res = pass();
      }
      return withHeaders(res, { admin });
    }

    const target = isPlatformPath ? `/saas${pathname}` : PLATFORM_ROUTES[pathname];
    if (!target) return notFound(); // platform host par storefront/admin/API nahi (shop path ya cookie ke bagair)
    if (isPlatformPath && !PLATFORM_COOKIES.some((n) => request.cookies.get(n)?.value)) {
      return withHeaders(NextResponse.redirect(new URL("/login", request.url)), { admin: true });
    }
    const url = request.nextUrl.clone();
    url.pathname = target;
    return withHeaders(NextResponse.rewrite(url, { request: { headers: reqHeaders } }), { admin: pathname !== "/" });
  }

  const isAdminPage = isAdminPath(pathname);
  const isAdminApi = pathname.startsWith("/api/ai/admin/");

  if ((isAdminPage || isAdminApi) && pathname !== "/admin/login") {
    const hasCookie = SESSION_COOKIES.some((n) => request.cookies.get(n)?.value);
    if (!hasCookie) {
      if (isAdminApi) return withHeaders(NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Admin sign-in required." } }, { status: 401 }), { admin: true });
      return withHeaders(NextResponse.redirect(new URL("/admin/login", request.url)), { admin: true });
    }
  }
  return withHeaders(pass(), { admin: isAdminPage || isAdminApi });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?)$).*)"],
};
