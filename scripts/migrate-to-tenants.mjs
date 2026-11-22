// Purane flat collections (products, orders, ...) ko tenants/<id>/<collection> mein COPY karta hai.
// Kuch delete nahi karta. Pehle dry-run:
//   node --env-file=.env.local scripts/migrate-to-tenants.mjs --dry            (default tenant: zubair-mobile)
//   node --env-file=.env.local scripts/migrate-to-tenants.mjs zubair-mobile    (asal copy)
// Dobara chalana safe hai (same doc id par overwrite). Verify ke baad purane top-level docs khud delete karein.
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const tenantId = args.find((a) => !a.startsWith("--")) || process.env.TENANT_ID || "zubair-mobile";
const COLLECTIONS = [
  "users", "carts", "wishlists", "products", "inventory", "categories", "brands", "reviews", "storeSettings",
  "orders", "warranties", "repairs", "tickets", "tradeIns", "notifications", "coupons", "staff", "auditLogs",
  "suppliers", "purchases", "devices", "stockMovements", "orderCosts", "meta",
];

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
if (!projectId || !clientEmail || !privateKey) {
  console.error("Missing FIREBASE_ADMIN_* variables.");
  process.exit(1);
}
if (!getApps().length) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
const db = getFirestore();
const root = db.collection("tenants").doc(tenantId);

let total = 0;
for (const name of COLLECTIONS) {
  const snap = await db.collection(name).get();
  let n = 0;
  let batch = db.batch();
  for (const d of snap.docs) {
    const data = d.data();
    // Sirf is tenant ke docs (ya jin par tenantId nahi tha).
    if (data.tenantId && data.tenantId !== tenantId) continue;
    n++;
    if (!dry) {
      batch.set(root.collection(name).doc(d.id), { ...data, tenantId }, { merge: true });
      if (n % 400 === 0) {
        await batch.commit();
        batch = db.batch();
      }
    }
  }
  if (!dry && n % 400 !== 0) await batch.commit();
  total += n;
  console.log(`${dry ? "[dry] " : ""}${name}: ${n} docs`);
}

if (!dry) {
  const t = await db.collection("tenants").doc(tenantId).get();
  if (!t.exists) console.log(`NOTE: tenants/${tenantId} doc nahi hai. Legacy mode (PLATFORM_ROOT_DOMAIN unset) mein zaroori nahi.`);
}
console.log(`${dry ? "Dry-run" : "Copied"} ${total} docs into tenants/${tenantId}/.`);
process.exit(0);
