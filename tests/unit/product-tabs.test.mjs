import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// UI component hai (JSX), isliye source-level checks: tabs, labels, review fields, aur product page wiring.
test("product details tabs", () => {
  const tabs = readFileSync(new URL("../../src/components/product/ProductDetailsTabs.jsx", import.meta.url), "utf8");
  for (const v of ['value="specs"', 'value="about"', 'value="reviews"']) assert.ok(tabs.includes(v), v);
  assert.ok(tabs.includes("Specifications") && tabs.includes("About") && tabs.includes("Reviews"));
  for (const f of ["r.rating", "r.title", "r.text", "r.authorName", "r.createdAt"]) assert.ok(tabs.includes(f), `uses ${f}`);
  assert.ok(!tabs.includes("review.name") && !tabs.includes("Quality Assured"), "no stale fields / fluff");
  const page = readFileSync(new URL("../../src/app/(store)/product/[slug]/page.jsx", import.meta.url), "utf8");
  assert.ok(page.includes("<ProductDetailsTabs product={product} reviews={reviews} />"));
  assert.ok(!page.includes("<ProductReviews"));
  const detail = readFileSync(new URL("../../src/components/product/product-detail.jsx", import.meta.url), "utf8");
  assert.ok(!detail.includes("<Tabs"), "tabs moved out of the info column");
});
