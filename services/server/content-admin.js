import "server-only";
import { AdminDataError } from "@/lib/admin/errors";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { slugify } from "@/lib/catalog/taxonomy";
import { tdb } from "@/lib/tenant/db";
import { FieldValue } from "firebase-admin/firestore";

// Coupons, FAQs aur blog posts: tenants/<id>/{coupons,faqs,posts}. Sab admin ke "content.manage" ke peeche.
const need = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured.");
};

async function list(name) {
  if (!isAdminConfigured) return [];
  const db = await tdb();
  const snap = await db.collection(name).where("tenantId", "==", db.id).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
const plain = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v && typeof v === "object" && typeof v.toDate === "function" ? v.toDate().toISOString() : v)));

export async function listCoupons() {
  return plain((await list("coupons")).sort((a, b) => a.code.localeCompare(b.code)));
}
export async function saveCoupon(data) {
  need();
  const db = await tdb();
  const { code, ...rest } = data;
  await db.collection("coupons").doc(code).set({ ...rest, code, tenantId: db.id, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
export async function deleteCoupon(id) {
  need();
  const db = await tdb();
  await db.collection("coupons").doc(id).delete();
}

export async function listFaqs() {
  return plain((await list("faqs")).sort((a, b) => String(a.createdAt?.toDate?.() ?? "").localeCompare(String(b.createdAt?.toDate?.() ?? ""))));
}
export async function saveFaq(data) {
  need();
  const db = await tdb();
  const ref = data.id ? db.collection("faqs").doc(data.id) : db.collection("faqs").doc();
  await ref.set({ q: data.q, a: data.a, tenantId: db.id, ...(data.id ? {} : { createdAt: FieldValue.serverTimestamp() }), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
export async function deleteFaq(id) {
  need();
  const db = await tdb();
  await db.collection("faqs").doc(id).delete();
}

export async function listPosts() {
  return plain((await list("posts")).sort((a, b) => String(b.date).localeCompare(String(a.date))));
}
export async function savePost(data) {
  need();
  const db = await tdb();
  const slug = data.slug || slugify(data.title);
  if (!slug) throw new AdminDataError("INVALID", "Enter a valid title.");
  await db.collection("posts").doc(slug).set(
    {
      slug, title: data.title, category: data.category, excerpt: data.excerpt, readTime: data.readTime, date: data.date,
      body: data.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
      tenantId: db.id, updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
}
export async function deletePost(id) {
  need();
  const db = await tdb();
  await db.collection("posts").doc(id).delete();
}
