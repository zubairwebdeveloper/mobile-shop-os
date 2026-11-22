import { NextResponse } from "next/server";
import { DEFAULT_TENANT_ID, PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import { resolveHost } from "@/lib/tenant/resolve";

// Next 16 "proxy" (pehle middleware). Yahan sirf sasti checks hain; asal verification (revocation,
// staff doc, permission) layout/actions/API mein hoti hai (defense in depth).
const SESSION_COOKIES = ["__Host-zm_admin", "zm_admin"];
const PLATFORM_COOKIES = ["__Host-zm_platform", "zm_platform"];
// Platform host (SaaS landing/signup/owner panel) ke public URL -> app/saas ke andar ke pages.
const PLATFORM_ROUTES = { "/": "/saas", "/signup": "/saas/signup", "/login": "/saas/login", "/platform": "/saas/platform" };
const notFound = () => withHeaders(new NextResponse("Not found", { status: 404 }), { admin: true });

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

export function proxy(request) {
  const { pathname } = request.nextUrl;

  // Host se (sirf Host header; koi client header nahi) decide hota hai ke platform hai ya shop.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const isPlatformHost = resolveHost(host, PLATFORM_ROOT_DOMAIN, DEFAULT_TENANT_ID).kind === "platform";
  if (pathname === "/saas" || pathname.startsWith("/saas/")) return notFound(); // sirf rewrite se, seedha kabhi nahi
  if (isPlatformHost) {
    // /platform, /platform/activity, /platform/shops/<id> bhi allowed (sab cookie ke peeche).
    const isPlatformPath = pathname === "/platform" || /^\/platform\/(activity|shops\/[a-z0-9-]{1,40})$/.test(pathname);
    const target = isPlatformPath ? `/saas${pathname}` : PLATFORM_ROUTES[pathname];
    if (!target) return notFound(); // platform host par storefront/admin/API nahi
    if (isPlatformPath && !PLATFORM_COOKIES.some((n) => request.cookies.get(n)?.value)) {
      return withHeaders(NextResponse.redirect(new URL("/login", request.url)), { admin: true });
    }
    const url = request.nextUrl.clone();
    url.pathname = target;
    return withHeaders(NextResponse.rewrite(url), { admin: pathname !== "/" });
  }

  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname.startsWith("/api/ai/admin/");

  if ((isAdminPage || isAdminApi) && pathname !== "/admin/login") {
    const hasCookie = SESSION_COOKIES.some((n) => request.cookies.get(n)?.value);
    if (!hasCookie) {
      if (isAdminApi) return withHeaders(NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Admin sign-in required." } }, { status: 401 }), { admin: true });
      return withHeaders(NextResponse.redirect(new URL("/admin/login", request.url)), { admin: true });
    }
  }
  return withHeaders(NextResponse.next(), { admin: isAdminPage || isAdminApi });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?)$).*)"],
};
