// Platform owner (Zubair Shop Cloud super-admin) banata hai: platformAdmins/<uid>.
//   node scripts/create-platform-admin.mjs owner@example.com
// Password env PLATFORM_ADMIN_PASSWORD se (sirf naya user banane par; min 12 chars). Mojooda user ka password nahi badalta.
import { readFileSync, existsSync } from "node:fs";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const raw of readFileSync(f, "utf8").replace(/^﻿/, "").split(/\r?\n/)) {
    const m = raw.trim().match(/^(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!m) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}
const email = (process.argv[2] || process.env.PLATFORM_ADMIN_EMAIL || "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Usage: node scripts/create-platform-admin.mjs zubairdevcoder@gmail.com");
  process.exit(1);
}
const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
if (!projectId || !clientEmail || !privateKey) {
  console.error("Missing FIREBASE_ADMIN_* variables.");
  process.exit(1);
}
if (!getApps().length) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
const auth = getAuth();
let user;
try {
  user = await auth.getUserByEmail(email);
  console.log("Existing Firebase user found; password unchanged.");
} catch {
  const password = process.env.PLATFORM_ADMIN_PASSWORD || "";
  if (password.length < 12) {
    console.error("Naya user: PLATFORM_ADMIN_PASSWORD (min 12 chars) set karein.");
    process.exit(1);
  }
  user = await auth.createUser({ email, password, displayName: "Platform Admin", emailVerified: true });
}
await getFirestore().collection("platformAdmins").doc(user.uid).set(
  { email, active: true, createdAt: FieldValue.serverTimestamp() },
  { merge: true },
);
console.log(`Platform admin ready: ${email} (uid ${user.uid}). Sign in at /login on the platform host.`);
process.exit(0);
