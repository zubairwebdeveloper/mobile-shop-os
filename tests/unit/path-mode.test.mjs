import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPlatformOwnPath, mapShopRest, parseShopPath, withBase } from "@/lib/tenant/path-mode";
import { buildSite } from "@/lib/tenant/site";

const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("parseShopPath: valid slug", () => {
  assert.deepEqual(parseShopPath("/shop/irfan-mobile"), { slug: "irfan-mobile", rest: "" });
  assert.deepEqual(parseShopPath("/shop/irfan-mobile/cart"), { slug: "irfan-mobile", rest: "/cart" });
  assert.equal(parseShopPath("/shop"), null);
  assert.equal(parseShopPath("/shop/"), null);
  assert.equal(parseShopPath("/shop/Bad_Slug"), null);
  assert.equal(parseShopPath("/shop/www/cart"), null, "reserved");
  assert.equal(parseShopPath("/products"), null);
});

test("mapShopRest: subpages -> internal routes, platform pages blocked", () => {
  assert.equal(mapShopRest(""), "/");
  assert.equal(mapShopRest("/"), "/");
  assert.equal(mapShopRest("/products"), "/shop");
  assert.equal(mapShopRest("/products/x"), "/product/x");
  assert.equal(mapShopRest("/categories/audio"), "/categories/audio");
  assert.equal(mapShopRest("/checkout/"), "/checkout");
  assert.equal(mapShopRest("/saas"), null);
  assert.equal(mapShopRest("/platform/shops/a"), null);
  assert.equal(mapShopRest("/a/../saas"), null);
});

test("isPlatformOwnPath / withBase", () => {
  for (const p of ["/", "/login", "/signup", "/platform", "/platform/activity"]) assert.ok(isPlatformOwnPath(p), p);
  for (const p of ["/cart", "/shop", "/admin", "/api/orders"]) assert.ok(!isPlatformOwnPath(p), p);
  assert.equal(withBase("/shop/a", "/"), "/shop/a");
  assert.equal(withBase("/shop/a", "/login"), "/shop/a/login");
  assert.equal(withBase("", "/"), "/");
  assert.equal(withBase(undefined, "/login"), "/login");
});

test("buildSite exposes base", () => {
  assert.equal(buildSite(null).base, "");
  assert.equal(buildSite(null, { url: "https://x.app/shop/a", base: "/shop/a" }).base, "/shop/a");
});

test("wiring: no unsupported subdomain links, buttons use path URL, API calls use base", () => {
  const detail = src("src/components/saas/shop-detail-client.jsx");
  assert.match(detail, /href=\{storePath\}/);
  assert.match(detail, /Copy store link/);
  assert.doesNotMatch(detail, /\$\{tenant\.slug\}\.\$\{rootDomain\}\$\{window/);
  assert.match(src("src/components/saas/signup-form.jsx"), /\/shop\/\$\{res\.tenantId\}\/admin\/login/);
  assert.match(src("src/app/layout.jsx"), /ctx\.pathMode\) notFound\(\)/);
  for (const f of ["src/features/orders/place-order.js", "src/lib/ai/client.js", "src/lib/account/client.js", "src/components/cart/coupon-form.jsx", "src/components/track/track-client.jsx"]) assert.match(src(f), /apiUrl\(/, f);
  assert.match(src("src/proxy.js"), /reqHeaders\.delete\(SHOP_HEADER\)/);
});
