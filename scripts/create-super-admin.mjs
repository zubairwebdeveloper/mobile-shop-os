// Permanent SUPER_ADMIN banata/repair karta hai. Credentials kahin save nahi hote:
//   node scripts/create-super-admin.mjs [tenantId]     (PowerShell: $env:SUPER_ADMIN_EMAIL="owner@example.com")
// Password terminal par poocha jata hai (echo band), ya SUPER_ADMIN_PASSWORD env se (CI/one-off).
// Agar user pehle se hai to password nahi badalta (sirf staff doc set karta hai).
// Zaroori env: FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY (ya .env.local load karein).
import { readFileSync, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

// Shop (tenant) id: pehla argument ya TENANT_ID env; default "zubair-mobile".
const TENANT_ID = process.argv[2] || process.env.TENANT_ID || "zubair-mobile";

// .env.local / .env padhta hai (Windows CRLF, quotes aur "export " prefix handle karta hai).
for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const raw of readFileSync(f, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const m = raw.trim().match(/^(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!m || m[2] === undefined) continue;
    const value = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
if (!projectId || !clientEmail || !privateKey) {
  const missing = [["FIREBASE_ADMIN_PROJECT_ID (ya NEXT_PUBLIC_FIREBASE_PROJECT_ID)", projectId], ["FIREBASE_ADMIN_CLIENT_EMAIL", clientEmail], ["FIREBASE_ADMIN_PRIVATE_KEY", privateKey]].filter(([, v]) => !v).map(([k]) => k);
  console.error(`Missing: ${missing.join(", ")}\nScript ye files dhoondti hai (current folder mein): .env.local, .env`);
  process.exit(1);
}

const ask = (q, silent = false) =>
  new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (silent) rl._writeToOutput = (s) => (s.includes(q) ? process.stdout.write(s) : null);
    rl.question(q, (a) => {
      rl.close();
      if (silent) process.stdout.write("\n");
      resolve(a);
    });
  });

const email = (process.env.SUPER_ADMIN_EMAIL || (await ask("Super admin email: "))).trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Invalid email.");
  process.exit(1);
}

initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
const auth = getAuth();
const db = getFirestore();

let user;
try {
  user = await auth.getUserByEmail(email);
  console.log("Existing Firebase user found; password unchanged.");
} catch {
  const password = process.env.SUPER_ADMIN_PASSWORD || (await ask("New password (min 12 chars): ", true));
  if (password.length < 12) {
    console.error("Password must be at least 12 characters.");
    process.exit(1);
  }
  user = await auth.createUser({ email, password, displayName: "Super Admin", emailVerified: true });
}

if (user.disabled) await auth.updateUser(user.uid, { disabled: false });
await db.collection("tenants").doc(TENANT_ID).collection("staff").doc(user.uid).set(
  { tenantId: TENANT_ID, provisioned: false, email, displayName: user.displayName || "Super Admin", role: "SUPER_ADMIN", active: true, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
  { merge: true },
);
console.log(`SUPER_ADMIN ready: ${email} (uid ${user.uid}). Shop: ${TENANT_ID}. Sign in at /admin/login.`);
process.exit(0);
