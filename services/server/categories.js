import "server-only";
import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { AdminDataError } from "@/lib/admin/errors";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { PRODUCT_CATEGORIES, resolveCategories, slugify } from "@/lib/catalog/taxonomy";
import { tdb } from "@/lib/tenant/db";
import { FieldValue } from "firebase-admin/firestore";

// Categories: tenants/<id>/categories/<slug>. Khali ho to default list (6 categories) chalti hai.
const need = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured.");
};

async function readStored() {
  const db = await tdb();
  const snap = await db.collection("categories").where("tenantId", "==", db.id).get();
  return snap.docs.map((d) => ({ slug: d.id, ...d.data(), updatedAt: undefined, createdAt: undefined }));
}

// Storefront ke liye (sirf active, sorted). Firebase na ho to default list.
export const getCategoryList = cache(async () => {
  if (!isAdminConfigured) return resolveCategories(null);
  try {
    return resolveCategories(await readStored());
  } catch (err) {
    unstable_rethrow(err);
    console.error("[categories] read failed:", err?.message);
    return resolveCategories(null);
  }
});

// Admin ke liye: inactive bhi, saath mein har category ke products ka count.
export async function listAdminCategories() {
  let stored = [];
  if (isAdminConfigured) {
    const db = await tdb();
    stored = await readStored();
    const snap = await db.collection("products").where("tenantId", "==", db.id).get();
    const counts = new Map();
    for (const d of snap.docs) counts.set(d.data().category, (counts.get(d.data().category) ?? 0) + 1);
    const base = stored.length > 0 ? stored : PRODUCT_CATEGORIES.map((c, i) => ({ ...c, order: i + 1, icon: "", active: true }));
    return base
      .map((c) => ({ id: c.slug, slug: c.slug, name: c.name, text: c.text ?? "", icon: c.icon || "smartphone", shape: c.shape || "phone", order: Number(c.order) || 0, active: c.active !== false, count: counts.get(c.slug) ?? 0, isDefault: stored.length === 0 }))
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  }
  return PRODUCT_CATEGORIES.map((c, i) => ({ id: c.slug, ...c, icon: "smartphone", order: i + 1, active: true, count: 0, isDefault: true }));
}

// Pehli write se pehle default categories save karte hain taake products ki purani categories gum na hon.
async function ensureSeeded(db) {
  const snap = await db.collection("categories").where("tenantId", "==", db.id).limit(1).get();
  if (!snap.empty) return;
  const batch = db.batch();
  PRODUCT_CATEGORIES.forEach((c, i) =>
    batch.set(db.collection("categories").doc(c.slug), { slug: c.slug, name: c.name, text: c.text, shape: c.shape, icon: "", order: i + 1, active: true, tenantId: db.id, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }),
  );
  await batch.commit();
}

export async function saveCategory(data) {
  need();
  const db = await tdb();
  const slug = data.slug || slugify(data.name);
  if (!slug) throw new AdminDataError("INVALID", "Enter a valid category name.");
  await ensureSeeded(db);
  const ref = db.collection("categories").doc(slug);
  const exists = (await ref.get()).exists;
  if (!data.slug && exists) throw new AdminDataError("EXISTS", "A category with this name already exists.");
  await ref.set(
    { slug, name: data.name, text: data.text, icon: data.icon, shape: data.shape, order: data.order, active: data.active, tenantId: db.id, ...(exists ? {} : { createdAt: FieldValue.serverTimestamp() }), updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
  return slug;
}

export async function deleteCategory(slug) {
  need();
  const db = await tdb();
  await ensureSeeded(db);
  const used = await db.collection("products").where("tenantId", "==", db.id).where("category", "==", slug).limit(1).get();
  if (!used.empty) throw new AdminDataError("IN_USE", "Move or delete the products in this category first.");
  await db.collection("categories").doc(slug).delete();
}

// Product save par: category list mein honi chahiye. Shape wapas deta hai.
export async function categoryShape(slug) {
  const list = isAdminConfigured ? await readStored() : [];
  const all = list.length > 0 ? list : PRODUCT_CATEGORIES;
  const c = all.find((x) => x.slug === slug);
  if (!c) throw new AdminDataError("INVALID", "Choose a valid category (add it under Categories first).");
  return c.shape || "phone";
}
