import "server-only";
import { unstable_rethrow } from "next/navigation";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { toPlain } from "@/lib/utils/serialize";
import { MOCK_FAQS, MOCK_POSTS } from "@/data/mock/content";

// Blog posts aur FAQs: Firebase configured ho to sirf shop ke apne docs (tenants/<id>/posts, faqs) - khali ho to khali.
// Mock demo content sirf tab jab Firebase Admin configured hi nahi.
async function readCollection(name, mock) {
  if (!isAdminConfigured) return mock;
  try {
    const db = await tdb();
    const snap = await db.collection(name).where("tenantId", "==", db.id).get();
    // toPlain: Firestore Timestamp (updatedAt, createdAt...) ko string banata hai, warna Client Components
    // (jaise PostCard) ko bhejte waqt Next.js "Only plain objects can be passed to Client Components" error deta hai.
    return snap.docs.map((d) => toPlain({ id: d.id, ...d.data() }));
  } catch (err) {
    unstable_rethrow(err);
    return [];
  }
}

export async function getSiteFaqs() {
  return (await readCollection("faqs", MOCK_FAQS)).filter((f) => f.q && f.a);
}

export async function getSitePosts() {
  const posts = (await readCollection("posts", MOCK_POSTS)).filter(
    (p) => p.slug && p.title,
  );
  return posts
    .map((p) => ({
      body: [],
      excerpt: "",
      category: "General",
      readTime: 3,
      date: "",
      ...p,
    }))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export async function getSitePost(slug) {
  return (await getSitePosts()).find((p) => p.slug === slug) ?? null;
}
