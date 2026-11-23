// Pure helpers: categories/brands ab fixed mock list nahi, shop ke apne products se nikalte hain.
export const PRODUCT_CATEGORIES = [
  { slug: "smartphones", name: "Smartphones", shape: "phone", text: "Smartphones" },
  { slug: "tablets", name: "Tablets", shape: "tablet", text: "Tablets" },
  { slug: "smartwatches", name: "Smartwatches", shape: "watch", text: "Smartwatches" },
  { slug: "audio", name: "Audio", shape: "earbuds", text: "Earbuds and headphones" },
  { slug: "chargers", name: "Chargers", shape: "charger", text: "Chargers" },
  { slug: "power-banks", name: "Power Banks", shape: "powerbank", text: "Power banks" },
];
export const CATEGORY_SHAPES = ["phone", "tablet", "watch", "earbuds", "charger", "powerbank"];
export const CATEGORY_ICONS = ["smartphone", "tablet", "watch", "headphones", "zap", "battery", "package", "laptop", "camera", "gamepad"];
export const PRODUCT_CONDITIONS = ["New", "Used", "Refurbished"];

export const slugify = (v) =>
  String(v ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

// "oneplus" -> "Oneplus", "power-banks" -> "Power Banks" (jab display naam stored na ho).
export const prettifySlug = (slug) =>
  String(slug ?? "").split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

export const brandLabel = (p) => p.brandName || prettifySlug(p.brand);

// Brands products se nikalte hain; admin ki stored list (naam/tagline/logo/order/hidden) us par lagti hai.
export function deriveBrands(products, stored) {
  const meta = new Map((Array.isArray(stored) ? stored : []).filter((b) => b && b.slug).map((b) => [b.slug, b]));
  const map = new Map();
  for (const p of Array.isArray(products) ? products : []) {
    if (!p.brand || map.has(p.brand)) continue;
    const m = meta.get(p.brand);
    if (m && m.active === false) continue; // hidden brand menu/filters/brand pages mein nahi
    map.set(p.brand, { slug: p.brand, name: m?.name || brandLabel(p), tagline: m?.tagline ?? "", logo: m?.logo ?? "", order: Number(m?.order) || 0 });
  }
  return [...map.values()].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

// Shop ki managed list (admin ne banai) ya default list; khali ho to default.
export function resolveCategories(stored) {
  const list = Array.isArray(stored) && stored.length > 0 ? stored : PRODUCT_CATEGORIES;
  return list
    .filter((c) => c && c.slug && c.name && c.active !== false)
    .map((c) => ({ slug: c.slug, name: c.name, text: c.text || c.name, shape: c.shape || "phone", icon: c.icon || "", order: Number(c.order) || 0 }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

// Storefront: sirf wo categories jin mein products hain. Product ki category list mein na ho to bhi dikhe (naam prettify).
export function deriveCategories(products, stored) {
  const managed = resolveCategories(stored);
  const known = new Set(managed.map((c) => c.slug));
  const used = new Set((Array.isArray(products) ? products : []).map((p) => p.category).filter(Boolean));
  const extra = [...used].filter((slug) => !known.has(slug) && !(Array.isArray(stored) && stored.length > 0)).map((slug) => ({ slug, name: prettifySlug(slug), text: prettifySlug(slug), shape: "phone", icon: "", order: 999 }));
  return [...managed, ...extra].filter((c) => used.has(c.slug));
}
