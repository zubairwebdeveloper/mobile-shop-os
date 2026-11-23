import "server-only";
import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { AdminDataError } from "@/lib/admin/errors";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { brandLabel, slugify } from "@/lib/catalog/taxonomy";
import { tdb } from "@/lib/tenant/db";
import { FieldValue } from "firebase-admin/firestore";

// Brands: tenants/<id>/brands/<slug> (sirf display info). Products ka brand text hi asal hai; yahan naam/tagline/logo/order/hidden.
const need = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured.");
};

async function readStored() {
  const db = await tdb();
  const snap = await db.collection("brands").where("tenantId", "==", db.id).get();
  return snap.docs.map((d) => {
    const x = d.data();
    return { slug: d.id, name: x.name, tagline: x.tagline ?? "", logo: x.logo ?? "", order: x.order ?? 0, active: x.active !== false };
  });
}

// Storefront ke liye (deriveBrands ke saath use hoti hai). Error par khali list (brands phir products se bante hain).
export const getBrandList = cache(async () => {
  if (!isAdminConfigured) return [];
  try {
    return await readStored();
  } catch (err) {
    unstable_rethrow(err);
    console.error("[brands] read failed:", err?.message);
    return [];
  }
});

// Admin: products wale brands + sirf-stored brands, har ek ke products count ke saath.
export async function listAdminBrands() {
  if (!isAdminConfigured) return [];
  const db = await tdb();
  const [stored, snap] = await Promise.all([readStored(), db.collection("products").where("tenantId", "==", db.id).get()]);
  const used = new Map();
  for (const d of snap.docs) {
    const p = d.data();
    if (!p.brand) continue;
    const e = used.get(p.brand) ?? { count: 0, label: brandLabel(p) };
    e.count += 1;
    used.set(p.brand, e);
  }
  const bySlug = new Map(stored.map((b) => [b.slug, b]));
  const slugs = new Set([...used.keys(), ...bySlug.keys()]);
  return [...slugs]
    .map((slug) => {
      const b = bySlug.get(slug);
      return { id: slug, slug, name: b?.name || used.get(slug)?.label || slug, tagline: b?.tagline ?? "", logo: b?.logo ?? "", order: b?.order ?? 0, active: b ? b.active : true, count: used.get(slug)?.count ?? 0 };
    })
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export async function saveBrand(data) {
  need();
  const db = await tdb();
  const slug = data.slug || slugify(data.name);
  if (!slug) throw new AdminDataError("INVALID", "Enter a valid brand name.");
  const ref = db.collection("brands").doc(slug);
  const exists = (await ref.get()).exists;
  await ref.set(
    { slug, name: data.name, tagline: data.tagline, logo: data.logo, order: data.order, active: data.active, tenantId: db.id, ...(exists ? {} : { createdAt: FieldValue.serverTimestamp() }), updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
  return slug;
}

// Sirf display info hatti hai (products nahi). Brand products se phir default naam ke saath dikhta rahega.
export async function deleteBrand(slug) {
  need();
  const db = await tdb();
  await db.collection("brands").doc(slug).delete();
}
