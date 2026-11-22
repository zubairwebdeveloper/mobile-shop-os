import "server-only";
import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { enrichProduct, getAllProducts } from "@/services/catalog";
import { getReviewStats } from "@/services/server/reviews";

// Firestore document -> UI product. Explicit field mapping (koi raw doc spread nahi).
export function mapProduct(doc, stock) {
  const d = doc.data();
  return enrichProduct({
    id: doc.id,
    slug: d.slug,
    name: d.name,
    brand: d.brand,
    brandName: d.brandName,
    category: d.category,
    shape: d.shape,
    badge: d.badge,
    summary: d.summary,
    tagline: d.tagline,
    description: d.description,
    images: d.images,
    image: d.image,
    gradient: d.gradient,
    basePrice: d.basePrice,
    compareAtPrice: d.compareAtPrice,
    ramOptions: d.ramOptions ?? [],
    storageOptions: d.storageOptions ?? [],
    colors: d.colors,
    condition: d.condition,
    rating: d.rating ?? 0,
    reviewCount: d.reviewCount ?? 0,
    featured: !!d.featured,
    bestseller: !!d.bestseller,
    releasedAt: d.releasedAt ?? "",
    specs: d.specs,
    highlights: d.highlights,
    warranty: d.warranty,
    stock: stock ?? 0,
  });
}

// Firebase configured ho to sirf shop ka apna (admin ka add kiya) catalog, khali ho to khali.
// Mock demo data sirf tab jab Firebase Admin configured hi nahi (local demo).
export const getCatalogProducts = cache(async () => {
  if (!isAdminConfigured) return getAllProducts();
  try {
    const db = await tdb();
    const [productsSnap, inventorySnap, stats] = await Promise.all([
      db.collection("products").where("tenantId", "==", db.id).where("status", "==", "active").get(),
      db.collection("inventory").where("tenantId", "==", db.id).get(),
      getReviewStats(),
    ]);
    const stock = new Map(inventorySnap.docs.map((d) => [d.id, d.data().stock]));
    // Rating/reviewCount hamesha asal approved reviews se (admin ke typed number se nahi).
    return productsSnap.docs.map((doc) => ({ ...mapProduct(doc, stock.get(doc.id)), ...(stats.get(doc.id) ?? { rating: 0, reviewCount: 0 }) }));
  } catch (err) {
    unstable_rethrow(err); // prerender ka bail-out nigalna nahi (warna khali catalog static shell mein bake ho jata)
    console.error("[catalog] Firestore read failed:", err?.message);
    return [];
  }
});
