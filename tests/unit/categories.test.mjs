import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deriveCategories, resolveCategories, PRODUCT_CATEGORIES } from "@/lib/catalog/taxonomy";
import { adminCategorySchema } from "@/lib/validations/content";
import { productSchema } from "@/lib/validations/admin";

const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("resolveCategories: khali ho to default, hidden nikal dein, order se sort", () => {
  assert.equal(resolveCategories(null).length, PRODUCT_CATEGORIES.length);
  assert.equal(resolveCategories([]).length, PRODUCT_CATEGORIES.length);
  const r = resolveCategories([
    { slug: "b", name: "B", order: 2 }, { slug: "a", name: "A", order: 1 }, { slug: "h", name: "H", order: 0, active: false },
  ]);
  assert.deepEqual(r.map((c) => c.slug), ["a", "b"]);
});

test("deriveCategories: sirf wo jin mein products hain; custom category kaam karti hai", () => {
  const stored = [{ slug: "gaming-phones", name: "Gaming Phones", text: "Fast", order: 1 }, { slug: "empty", name: "Empty", order: 2 }];
  const out = deriveCategories([{ category: "gaming-phones" }], stored);
  assert.deepEqual(out.map((c) => c.slug), ["gaming-phones"]);
  assert.equal(out[0].text, "Fast");
});

test("deriveCategories: managed list ho to hidden category ke products ki category zahir nahi hoti", () => {
  const stored = [{ slug: "x", name: "X", active: false }, { slug: "y", name: "Y" }];
  assert.deepEqual(deriveCategories([{ category: "x" }, { category: "y" }], stored).map((c) => c.slug), ["y"]);
});

test("deriveCategories: stored nahi to purani unknown category prettify ho kar dikhti hai", () => {
  const out = deriveCategories([{ category: "power-banks" }, { category: "gaming-phones" }], null);
  assert.deepEqual(out.map((c) => c.slug).sort(), ["gaming-phones", "power-banks"]);
});

test("category schema validate karta hai", () => {
  assert.equal(adminCategorySchema.safeParse({ name: "A" }).success, false);
  const ok = adminCategorySchema.safeParse({ name: "Gaming Phones", order: 3 });
  assert.equal(ok.success, true);
  assert.equal(ok.data.icon, "smartphone");
  assert.equal(adminCategorySchema.safeParse({ name: "Gaming", icon: "nope", order: 1 }).success, false);
});

test("product schema ab koi bhi valid category slug leta hai (enum nahi)", () => {
  const v = src("src/lib/validations/admin.js");
  assert.doesNotMatch(v, /category: z\.enum/);
  assert.match(v, /category: z\.string\(\)/);
  assert.equal(typeof productSchema.safeParse, "function");
});

test("wiring: page, nav, rbac, rules, product form, storefront", () => {
  assert.match(src("src/lib/auth/rbac.js"), /"\/admin\/categories": "content\.manage"/);
  assert.match(src("src/components/admin/admin-shell.jsx"), /\/admin\/categories/);
  assert.match(src("firestore.rules"), /match \/categories\/\{id\}/);
  assert.match(src("src/components/admin/products-table.jsx"), /categories\.some/);
  assert.match(src("src/components/layout/store-shell.jsx"), /categories=\{categories\}/);
  assert.match(src("src/services/server/categories.js"), /IN_USE/);
  assert.match(src("src/services/server/admin-data.js"), /categoryShape\(data\.category\)/);
});

import { deriveBrands } from "@/lib/catalog/taxonomy";
import { adminBrandSchema } from "@/lib/validations/content";

test("deriveBrands: stored info overlay, hidden brands nikal dein, order", () => {
  const products = [{ brand: "samsung", brandName: "Samsung" }, { brand: "oneplus" }, { brand: "apple", brandName: "Apple" }];
  const stored = [
    { slug: "samsung", name: "Samsung Galaxy", tagline: "Galaxy", logo: "https://x.pk/s.png", order: 2 },
    { slug: "apple", name: "Apple", active: false },
    { slug: "unused", name: "Unused" },
  ];
  const out = deriveBrands(products, stored);
  assert.deepEqual(out.map((b) => b.slug), ["oneplus", "samsung"]);
  assert.equal(out.find((b) => b.slug === "samsung").name, "Samsung Galaxy");
  assert.equal(out.find((b) => b.slug === "oneplus").name, "Oneplus");
  assert.equal(deriveBrands(products).length, 3);
});

test("brand schema", () => {
  assert.equal(adminBrandSchema.safeParse({ name: "A" }).success, false);
  assert.equal(adminBrandSchema.safeParse({ name: "Tecno", logo: "http://x" }).success, false);
  assert.equal(adminBrandSchema.safeParse({ name: "Tecno", logo: "https://x.pk/l.png", order: 1 }).success, true);
  assert.equal(adminBrandSchema.safeParse({ name: "Tecno", order: 1 }).success, true);
  assert.match(readFileSync(new URL("../../src/lib/auth/rbac.js", import.meta.url), "utf8"), /"\/admin\/brands": "content\.manage"/);
});

test("deriveBrands/deriveCategories: products undefined ho to crash nahi (purane BrandStrip ke saath bhi)", () => {
  assert.deepEqual(deriveBrands(undefined), []);
  assert.deepEqual(deriveCategories(undefined, null), []);
});
