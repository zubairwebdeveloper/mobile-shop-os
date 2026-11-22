import "server-only";
import { unstable_rethrow } from "next/navigation";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { toIso } from "@/lib/orders/order-view";

// Public approved reviews for one product. Sirf safe fields (authorName pehle se "Ali K." hai).
// Equality-only query (koi composite index nahi); JS mein sort.
export async function getApprovedReviews(productId, max = 50) {
  const db = await tdb();
  if (!isAdminConfigured) return [];
  try {
    const snap = await db.collection("reviews").where("productId", "==", productId).get();
    return snap.docs
      .map((d) => d.data())
      .filter((r) => r.status === "approved" && r.tenantId === db.id)
      .map((r) => ({ authorName: r.authorName, rating: r.rating, title: r.title, text: r.text, createdAt: toIso(r.createdAt) }))
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
      .slice(0, max);
  } catch (err) {
    unstable_rethrow(err);
    return [];
  }
}

// Shop ke saare approved reviews (equality query, JS mein sort). Home testimonials aur product rating ke liye.
async function allApproved() {
  if (!isAdminConfigured) return [];
  try {
    const db = await tdb();
    const snap = await db.collection("reviews").where("status", "==", "approved").get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((r) => r.tenantId === db.id);
  } catch (err) {
    unstable_rethrow(err);
    return [];
  }
}

export async function getLatestApprovedReviews(limit = 6) {
  return (await allApproved())
    .map((r) => ({ id: r.id, authorName: r.authorName, rating: r.rating, title: r.title, text: r.text, productName: r.productName ?? "", createdAt: toIso(r.createdAt) }))
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, limit);
}

// productId -> { rating (1 decimal), reviewCount } sirf approved reviews se.
export async function getReviewStats() {
  const stats = new Map();
  for (const r of await allApproved()) {
    if (typeof r.rating !== "number") continue;
    const s = stats.get(r.productId) ?? { sum: 0, reviewCount: 0 };
    s.sum += r.rating;
    s.reviewCount += 1;
    stats.set(r.productId, s);
  }
  return new Map([...stats].map(([id, s]) => [id, { rating: Math.round((s.sum / s.reviewCount) * 10) / 10, reviewCount: s.reviewCount }]));
}
