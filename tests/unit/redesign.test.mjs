import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { specLine } from "@/lib/catalog/spec-line";

const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("specLine: RAM aur storage nikalta hai", () => {
  assert.equal(specLine({ specs: { RAM: "8 GB", Storage: "256 GB", Display: "6.7in" } }), "8 GB / 256 GB");
  assert.equal(specLine({ specs: { Memory: "8", "Internal storage": "128 GB" } }), "8 GB RAM / 128 GB".replace("8 GB RAM", "8 RAM"));
  assert.equal(specLine({ specs: { Display: "6in" } }), "");
  assert.equal(specLine({}), "");
  assert.equal(specLine({ specs: [] }), "");
  assert.equal(specLine({ specs: { RAM: "x".repeat(40) } }), "");
});

test("hero: koi bana-banaya claim ya SaaS slogan nahi", () => {
  const h = src("src/components/home/hero.jsx");
  for (const bad of ["Manage Everything", "89,999", "200MP", "Free delivery above", "100%", "48 h"]) assert.ok(!h.includes(bad), bad);
  assert.match(h, /site\.tagline/);
  assert.match(src("src/app/(store)/page.jsx"), /<Hero products=/);
});

test("product page: sticky buy bar, koi jhoota 'nationwide/7-day returns' nahi", () => {
  const d = src("src/components/product/product-detail.jsx");
  assert.match(d, /IntersectionObserver/);
  assert.ok(!/7-day returns|Nationwide delivery/.test(d));
});

test("cart: asli photo (image) cart item mein", () => {
  assert.match(src("src/lib/cart/items.js"), /image: product\.images\?\.\[0\]/);
  assert.match(src("src/components/cart/cart-line.jsx"), /CartThumb/);
  assert.match(src("src/components/checkout/checkout-client.jsx"), /CartThumb/);
});

test("footer: dead '#' social links nahi", () => {
  assert.ok(!src("src/components/layout/footer.jsx").includes('href: "#"'));
});

import { themeCss, normalizeTheme, THEME_IDS } from "@/lib/theme/presets";

test("noir theme: default, poora palette, admin alag", () => {
  assert.equal(normalizeTheme(undefined), "noir");
  assert.ok(THEME_IDS.includes("noir") && THEME_IDS.includes("blue"));
  const css = themeCss("noir");
  for (const hex of ["#09090b", "#111216", "#19191d", "#d4af37", "#f5d76e", "#f8fafc", "#a1a1aa"]) assert.ok(css.includes(hex), hex);
  assert.match(css, /^html:root,html\.dark\{/);
  assert.ok(themeCss("blue").includes("#2563eb"));
  assert.match(src("src/app/globals.css"), /body:has\(\.admin-surface\)/);
  assert.match(src("src/app/admin/layout.jsx"), /admin-surface/);
  assert.match(src("src/lib/validations/tenant.js"), /"noir"/);
});

test("hero: reduced motion + asli data + brief ka CTA", () => {
  const h = src("src/components/home/hero.jsx");
  assert.match(h, /useReducedMotion/);
  assert.match(h, /Explore Smartphones/);
  assert.match(h, /Discover Deals/);
  assert.match(src("src/components/home/offers.jsx"), /id="deals"/);
});

test("card/nav/footer: micro-interactions aur asli data", () => {
  assert.match(src("src/components/product/product-card.jsx"), /setAdded/);
  assert.match(src("src/components/layout/navbar.jsx"), /scale-x-0/);
  assert.match(src("src/components/layout/store-shell.jsx"), /<ScrollProgress/);
  assert.match(src("src/components/layout/footer.jsx"), /enabledMethods/);
  assert.match(src("src/components/layout/footer.jsx"), /group-hover\/fl:scale-x-100/);
});

test("more animations/features wiring", () => {
  assert.match(src("src/app/(store)/page.jsx"), /<StatsStrip/);
  assert.match(src("src/components/home/stats-strip.jsx"), /CountUp/);
  assert.match(src("src/components/home/brand-strip.jsx"), /marquee_40s/);
  assert.match(src("src/app/globals.css"), /@keyframes marquee/);
  assert.match(src("src/components/home/hero.jsx"), /<Magnetic>/);
  assert.match(src("src/components/product/product-card.jsx"), /<QuickView/);
  assert.match(src("src/components/cart/order-summary.jsx"), /role="progressbar"/);
  assert.match(src("src/app/(store)/template.jsx"), /fade-in-0/);
  assert.match(src("src/components/animations/count-up.jsx"), /useReducedMotion/);
});
