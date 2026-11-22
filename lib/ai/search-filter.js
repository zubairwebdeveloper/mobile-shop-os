// AI natural-language query ko filters mein badalti hai; filters server khud apply karta hai.
// Isse AI kabhi "products invent" nahi kar sakta aur prices/stock hamesha asli rehte hain.
export function applyAiFilters(products, f, brandSlugs = []) {
  const brands = (f.brands ?? []).filter((b) => brandSlugs.includes(b));
  const categories = f.categories ?? [];
  const keywords = (f.keywords ?? []).map((k) => String(k).toLowerCase()).filter(Boolean).slice(0, 6);

  let list = products.filter((p) => {
    if (typeof f.maxPrice === "number" && f.maxPrice > 0 && p.price > f.maxPrice) return false;
    if (typeof f.minPrice === "number" && f.minPrice > 0 && p.price < f.minPrice) return false;
    if (brands.length && !brands.includes(p.brand)) return false;
    if (categories.length && !categories.includes(p.category)) return false;
    if (typeof f.minRam === "number" && f.minRam > 0 && !p.rams.some((r) => r >= f.minRam)) return false;
    if (typeof f.minStorage === "number" && f.minStorage > 0 && !p.storages.some((s) => s >= f.minStorage)) return false;
    if (f.condition && p.condition.toLowerCase() !== String(f.condition).toLowerCase()) return false;
    if (f.inStockOnly && !p.inStock) return false;
    return true;
  });

  if (keywords.length) {
    const hay = (p) => `${p.name} ${p.category} ${Object.values(p.specs ?? {}).join(" ")}`.toLowerCase();
    const scored = list.map((p) => ({ p, hits: keywords.filter((k) => hay(p).includes(k)).length }));
    // keywords ranking ke liye hain, hard filter nahi (warna "good camera" se sab nikal jata).
    list = scored.sort((a, b) => b.hits - a.hits || b.p.rating - a.p.rating).map((x) => x.p);
  } else {
    list = [...list].sort((a, b) => b.rating - a.rating);
  }
  return list;
}
