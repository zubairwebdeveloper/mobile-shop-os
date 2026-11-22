// Deploy se pehle environment verify: `node scripts/check-env.mjs` (ya `NODE_ENV=production`-style strict mode: --strict).
// .env.local / .env bhi padhta hai (Windows CRLF theek). Secret values kabhi print nahi hoti.
import { existsSync, readFileSync } from "node:fs";

for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const raw of readFileSync(f, "utf8").replace(/^﻿/, "").split(/\r?\n/)) {
    const m = raw.trim().match(/^(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!m) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}

const strict = process.argv.includes("--strict");
const env = (k) => (process.env[k] ?? "").trim();
const problems = [];
const warnings = [];
const need = (k, why) => !env(k) && problems.push(`${k} missing - ${why}`);
const want = (k, why) => !env(k) && warnings.push(`${k} not set - ${why}`);

for (const k of ["API_KEY", "AUTH_DOMAIN", "PROJECT_ID", "STORAGE_BUCKET", "MESSAGING_SENDER_ID", "APP_ID"]) need(`NEXT_PUBLIC_FIREBASE_${k}`, "Firebase web app config");
need("FIREBASE_ADMIN_PROJECT_ID", "server writes/admin panel");
need("FIREBASE_ADMIN_CLIENT_EMAIL", "server writes/admin panel");
need("FIREBASE_ADMIN_PRIVATE_KEY", "server writes/admin panel");
want("GEMINI_API_KEY", "AI features will be hidden");
want("NEXT_PUBLIC_WHATSAPP_NUMBER", "WhatsApp links will be hidden");
want("NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY", "App Check disabled");

const site = env("NEXT_PUBLIC_SITE_URL");
if (!site) problems.push("NEXT_PUBLIC_SITE_URL missing - canonical URLs, sitemap");
else if (strict && !/^https:\/\//.test(site)) problems.push("NEXT_PUBLIC_SITE_URL must be https:// in production");
else if (/localhost|127\.0\.0\.1/.test(site)) warnings.push("NEXT_PUBLIC_SITE_URL points to localhost");

if (env("FIREBASE_ADMIN_PRIVATE_KEY") && !env("FIREBASE_ADMIN_PRIVATE_KEY").includes("BEGIN PRIVATE KEY")) problems.push("FIREBASE_ADMIN_PRIVATE_KEY does not look like a PEM key");
if (env("NEXT_PUBLIC_FIREBASE_PROJECT_ID") && env("FIREBASE_ADMIN_PROJECT_ID") && env("NEXT_PUBLIC_FIREBASE_PROJECT_ID") !== env("FIREBASE_ADMIN_PROJECT_ID")) problems.push("Client and Admin Firebase project ids differ");
if (env("NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG") === "true" && strict) problems.push("NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG must be false in production");
const root = env("PLATFORM_ROOT_DOMAIN"), pubRoot = env("NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN");
if (root && pubRoot && root !== pubRoot) problems.push("PLATFORM_ROOT_DOMAIN and NEXT_PUBLIC_PLATFORM_ROOT_DOMAIN differ");
if (!root && !pubRoot) warnings.push("PLATFORM_ROOT_DOMAIN not set - single-shop mode (no SaaS signup)");
else if (strict && /localhost/.test(root || pubRoot)) problems.push("PLATFORM_ROOT_DOMAIN must be your real domain in production");
// Purani temp-admin leftovers.
for (const k of Object.keys(process.env)) if (k.startsWith("TEMP_ADMIN")) problems.push(`${k} is set - temporary admin was removed in Phase 09; delete it`);
// Secrets galti se public na hon.
for (const k of Object.keys(process.env)) if (/^NEXT_PUBLIC_.*(SECRET|PRIVATE|SERVICE|ADMIN_KEY|GEMINI)/i.test(k)) problems.push(`${k}: secrets must never use the NEXT_PUBLIC_ prefix`);

for (const w of warnings) console.log(`WARN  ${w}`);
for (const p of problems) console.log(`FAIL  ${p}`);
console.log(problems.length ? `\n${problems.length} problem(s). Fix before deploying.` : "\nEnvironment looks good.");
process.exit(problems.length ? 1 : 0);
