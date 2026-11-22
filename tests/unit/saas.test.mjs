import test from "node:test";
import assert from "node:assert/strict";

test("tenant resolution and plans (pure)", async () => {
  const m = await import("../barrels/saas.mjs");
  const R = (h) => m.resolveHost(h, "shops.test", "dflt");
  assert.deepEqual(m.resolveHost("anything.com", "", "dflt"), { kind: "default", tenantId: "dflt" });
  assert.equal(R("shops.test").kind, "platform");
  assert.equal(R("WWW.Shops.Test:3000").kind, "platform");
  assert.deepEqual(R("alpha.shops.test"), { kind: "slug", slug: "alpha", host: "alpha.shops.test" });
  assert.equal(R("admin.shops.test").kind, "unknown"); // reserved
  assert.equal(R("a.b.shops.test").kind, "unknown");
  assert.equal(R("shops.test.evil.com").kind, "custom"); // looks similar but is a different domain
  assert.equal(R("").kind, "unknown");
  assert.equal(R("evilshops.test").kind, "custom");
  for (const s of ["ab", "-ab", "ab-", "a--b", "UPPER", "has space", "x".repeat(31), "admin", "www"]) assert.equal(m.isValidSlug(s), false, s);
  for (const s of ["abc", "my-shop", "shop123"]) assert.equal(m.isValidSlug(s), true, s);
  assert.equal(m.isAllowedCustomDomain("shop.example.com", "shops.test"), true);
  for (const d of ["shops.test", "x.shops.test", "localhost", "1.2.3.4", "nodots", ""]) assert.equal(m.isAllowedCustomDomain(d, "shops.test"), false, d);

  const now = Date.UTC(2026, 0, 10);
  const day = 86_400_000;
  let p = m.effectivePlan({ status: "trial", trialEndsAt: now + 3 * day }, now);
  assert.ok(p.active && p.trial && p.id === "growth" && p.daysLeft === 3);
  p = m.effectivePlan({ status: "trial", trialEndsAt: now - day }, now);
  assert.ok(p.active && p.id === "starter" && p.expired);
  p = m.effectivePlan({ status: "active", plan: "pro", paidUntil: now + day }, now);
  assert.ok(p.id === "pro" && m.planAllows(p, "ai"));
  p = m.effectivePlan({ status: "active", plan: "pro", paidUntil: now - day }, now);
  assert.equal(p.id, "starter");
  p = m.effectivePlan({ status: "active", plan: "growth" }, now); // no paidUntil = manual/lifetime
  assert.equal(p.id, "growth");
  p = m.effectivePlan({ status: "suspended", plan: "pro" }, now);
  assert.ok(!p.active && !m.planAllows(p, "ai") && !m.withinLimit(p, "staff", 0));
  assert.equal(m.effectivePlan({ status: "active", plan: "weird" }, now).id, "starter");
  assert.ok(m.withinLimit(m.effectivePlan({ status: "active", plan: "starter" }, now), "staff", 1));
  assert.ok(!m.withinLimit(m.effectivePlan({ status: "active", plan: "starter" }, now), "staff", 2));
  assert.equal(m.monthKey(new Date(Date.UTC(2026, 10, 5))), "202611");
});
