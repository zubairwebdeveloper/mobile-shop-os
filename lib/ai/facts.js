import { getBrandName } from "@/services/catalog";

// ---- Model ko jane wala catalog "facts" (sirf server ke asli data se) --------------------------
const SPEC_LIMIT = 8;

export function productFactLine(p) {
  const specs = Object.entries(p.specs ?? {})
    .slice(0, SPEC_LIMIT)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
  const stock = p.stock <= 0 ? "out of stock" : p.stock <= 5 ? "low stock" : "in stock"; // exact count nahi
  return [
    p.id,
    p.name,
    getBrandName(p.brand),
    p.category,
    p.condition,
    `Rs. ${p.price}`,
    stock,
    `rating ${p.rating}`,
    `RAM ${p.rams?.join("/")}GB`,
    `storage ${p.storages?.join("/")}GB`,
    specs,
  ].join(" | ");
}

export const MAX_FACT_PRODUCTS = 60;

export function catalogFacts(products) {
  const list = [...products].sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).slice(0, MAX_FACT_PRODUCTS);
  return `CATALOG (id | name | brand | category | condition | price | availability | rating | RAM | storage | specs):\n${list
    .map(productFactLine)
    .join("\n")}`;
}

// ---- Output guard: AI ke text mein sirf wohi prices rehne dete hain jo catalog mein hain ------------
const PRICE_RE = /(?:Rs\.?|PKR)\s*([\d][\d,]*)/gi;

export function allowedPrices(products) {
  const set = new Set();
  for (const p of products) {
    set.add(p.price);
    if (p.compareAtPrice) set.add(p.compareAtPrice);
  }
  return set;
}

export function sanitizeAiText(text, allowed) {
  return String(text ?? "")
    .replace(PRICE_RE, (match, digits) => (allowed.has(Number(digits.replaceAll(",", ""))) ? match : "the listed price"))
    .trim();
}

// AI ke diye hue IDs: sirf wohi jo asli catalog mein hain, duplicate nahi, max `limit`.
export function validIds(ids, products, limit = 6) {
  const known = new Set(products.map((p) => p.id));
  return [...new Set((Array.isArray(ids) ? ids : []).filter((id) => typeof id === "string" && known.has(id)))].slice(0, limit);
}
