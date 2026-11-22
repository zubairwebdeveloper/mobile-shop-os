import test from "node:test";
import assert from "node:assert/strict";

test("dashboard", async () => {
  const { buildDashboard } = await import("../../src/lib/reports/dashboard.js");
  const now = Date.parse("2026-11-20T12:00:00Z");
  const o = (id, day, status, total, extra = {}) => ({ id, statusKey: status, createdAt: `${day}T10:00:00Z`, totals: { total }, items: [], paymentMethodId: "cod", isPaid: false, ...extra });
  const orders = [
    o("1", "2026-11-20", "delivered", 1000, { items: [{ productId: "a", name: "A", qty: 2, unitPrice: 500 }], isPaid: true }),
    o("2", "2026-11-19", "pending", 2000, { items: [{ productId: "b", name: "B", qty: 1, unitPrice: 2000 }, { productId: "a", name: "A", qty: 1, unitPrice: 500 }] }),
    o("3", "2026-11-19", "cancelled", 9999, { items: [{ productId: "c", name: "C", qty: 50, unitPrice: 1 }] }),
    o("4", "2026-11-10", "confirmed", 500, { paymentMethodId: "easypaisa" }),
    o("5", "2026-11-12", "shipped", 700),
    o("6", "2026-10-01", "delivered", 5000), // 14-din window se bahar
  ];
  const d = buildDashboard(orders, now, 14);
  assert.equal(d.daily.length, 14);
  assert.equal(d.daily.at(-1).date, "2026-11-20");
  assert.equal(d.daily.at(-1).revenue, 1000);
  assert.equal(d.daily.find((x) => x.date === "2026-11-19").revenue, 2000, "cancelled excluded");
  assert.equal(d.daily.reduce((s, x) => s + x.revenue, 0), 1000 + 2000 + 500 + 700, "outside window excluded");
  assert.equal(d.thisWeek, 3000);
  assert.equal(d.prevWeek, 1200);
  assert.equal(d.change, 150);
  assert.deepEqual(d.top.map((p) => [p.name, p.qty]), [["A", 3], ["B", 1]], "top sellers by qty, cancelled ignored");
  assert.equal(d.awaitingPayment, 1);
  assert.equal(d.toShip, 1);
  assert.equal(d.pending, 1);
  assert.equal(d.avgOrder, Math.round((1000 + 2000 + 500 + 700 + 5000) / 5));
  const empty = buildDashboard([], now);
  assert.equal(empty.change, 0);
  assert.equal(empty.maxRevenue, 1);
  assert.equal(buildDashboard([o("x", "2026-11-20", "delivered", 100)], now).change, 100, "no previous week -> +100%");
});
