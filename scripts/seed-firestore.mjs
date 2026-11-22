// Demo catalog ko Firestore mein seed karta hai.
//   node --env-file=.env.local scripts/seed-firestore.mjs [tenantId]   (data tenants/<id>/... ke andar jata hai)
// Dobara chalane par documents overwrite (merge) hote hain, duplicate nahi banate.
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { MOCK_PRODUCTS } from "../src/data/mock/products.js";
import { MOCK_BRANDS, MOCK_CATEGORIES } from "../src/data/mock/taxonomy.js";
import { MOCK_COUPONS } from "../src/data/mock/coupons.js";

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
const tenantId = process.argv[2] || process.env.TENANT_ID || "zubair-mobile";

if (!projectId || !clientEmail || !privateKey) {
  console.error("Missing FIREBASE_ADMIN_* variables. Fill .env.local first.");
  process.exit(1);
}

if (!getApps().length) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
const db = getFirestore();
const now = FieldValue.serverTimestamp();

const root = db.collection("tenants").doc(tenantId);
const batch = db.batch();

for (const p of MOCK_PRODUCTS) {
  const { stock, ...catalog } = p; // stock catalog mein nahi, inventory collection mein jata hai
  batch.set(
    root.collection("products").doc(p.id),
    { ...catalog, tenantId, status: "active", createdAt: now, updatedAt: now },
    { merge: true },
  );
  batch.set(
    root.collection("inventory").doc(p.id),
    { productId: p.id, tenantId, stock, updatedAt: now },
    { merge: true },
  );
}

for (const b of MOCK_BRANDS) {
  batch.set(root.collection("brands").doc(b.slug), { ...b, tenantId, createdAt: now }, { merge: true });
}
for (const c of MOCK_CATEGORIES) {
  batch.set(root.collection("categories").doc(c.slug), { ...c, tenantId, createdAt: now }, { merge: true });
}
for (const c of MOCK_COUPONS) {
  batch.set(root.collection("coupons").doc(c.code), { ...c, tenantId, active: true, createdAt: now }, { merge: true });
}

batch.set(
  root.collection("storeSettings").doc(tenantId),
  {
    tenantId,
    name: "ZUBAIR MOBILE",
    currency: "PKR",
    freeShippingThreshold: 25000,
    shippingFee: 350,
    updatedAt: now,
  },
  { merge: true },
);

await batch.commit();
console.log(
  `Seeded tenant "${tenantId}": ${MOCK_PRODUCTS.length} products + inventory, ${MOCK_BRANDS.length} brands, ${MOCK_CATEGORIES.length} categories, ${MOCK_COUPONS.length} coupons.`,
);
