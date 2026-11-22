// Deploy ke baad live site par safety/smoke checks: `node scripts/smoke.mjs https://your-domain.com`
// Public pages chalte hain, admin/API bina login ke band hain, security headers lage hain.
const base = (process.argv[2] ?? process.env.SMOKE_URL ?? "").replace(/\/$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error("Usage: node scripts/smoke.mjs https://your-domain.com");
  process.exit(2);
}

let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failed++;
};
const get = (path, init = {}) => fetch(base + path, { redirect: "manual", ...init });
const post = (path, body = {}) =>
  get(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

// 1. Public pages
for (const p of ["/", "/shop", "/brands", "/deals", "/faq", "/contact", "/cart", "/login"]) {
  const r = await get(p).catch(() => null);
  check(`public ${p} responds`, !!r && r.status < 400, r?.status);
}
const health = await get("/api/health").catch(() => null);
check("/api/health ok", health?.status === 200 && (await health.json().catch(() => ({}))).status === "ok");

// 2. Security headers
const home = await get("/");
check("X-Content-Type-Options", home.headers.get("x-content-type-options") === "nosniff");
check("X-Frame-Options", home.headers.get("x-frame-options") === "DENY");
check("Referrer-Policy", !!home.headers.get("referrer-policy"));
check("X-Powered-By hidden", !home.headers.get("x-powered-by"));
if (base.startsWith("https://")) check("HSTS", !!home.headers.get("strict-transport-security"));

// 3. Admin must be closed without a session
for (const p of ["/admin", "/admin/orders", "/admin/staff", "/admin/audit"]) {
  const r = await get(p);
  check(`${p} redirects to login`, r.status >= 300 && r.status < 400 && (r.headers.get("location") ?? "").includes("/admin/login"), r.status);
}
const login = await get("/admin/login");
check("/admin/login is not indexable", (login.headers.get("x-robots-tag") ?? "").includes("noindex"));
check("/admin not cached", (login.headers.get("cache-control") ?? "").includes("no-store"));

// 4. APIs reject anonymous callers
for (const p of ["/api/ai/admin/assistant", "/api/ai/admin/insights", "/api/ai/admin/description"]) {
  const r = await post(p);
  check(`${p} -> 401`, r.status === 401, r.status);
}
for (const a of ["review-save", "ticket-create", "repair-book", "tradein-submit"]) {
  const r = await post(`/api/account/${a}`);
  check(`/api/account/${a} -> 401`, r.status === 401, r.status);
}
const unknown = await post("/api/account/does-not-exist");
check("unknown account action rejected", [401, 404, 405].includes(unknown.status), unknown.status);
const order = await post("/api/orders", {});
check("/api/orders rejects anonymous/invalid", order.status >= 400 && order.status < 500, order.status);

console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll smoke checks passed.");
process.exit(failed ? 1 : 0);
