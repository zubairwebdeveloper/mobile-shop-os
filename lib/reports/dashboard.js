// Admin dashboard ke numbers (pure). Orders = listAdminOrders ka view (createdAt ISO, statusKey, totals, items, paymentMethodId, isPaid).
const DAY = 86_400_000;
const dayKey = (d) => new Date(d).toISOString().slice(0, 10);

export function buildDashboard(orders, now = Date.now(), days = 14) {
  const live = orders.filter((o) => o.statusKey !== "cancelled");
  const t = (o) => o.totals?.total ?? 0;

  // Roz ka revenue (UTC din) pichle `days` din
  const start = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate()) - (days - 1) * DAY;
  const daily = Array.from({ length: days }, (_, i) => ({ date: dayKey(start + i * DAY), revenue: 0, orders: 0 }));
  const idx = new Map(daily.map((d, i) => [d.date, i]));
  for (const o of live) {
    const i = idx.get(dayKey(o.createdAt));
    if (i !== undefined) {
      daily[i].revenue += t(o);
      daily[i].orders += 1;
    }
  }

  // Is hafte (last 7 din) vs pichla hafta
  const half = Math.floor(days / 2);
  const thisWeek = daily.slice(-7).reduce((s, d) => s + d.revenue, 0);
  const prevWeek = daily.slice(-14, -7).reduce((s, d) => s + d.revenue, 0);
  const change = prevWeek > 0 ? Math.round(((thisWeek - prevWeek) / prevWeek) * 100) : thisWeek > 0 ? 100 : 0;

  // Top selling (qty, phir revenue), sirf non-cancelled
  const prod = new Map();
  for (const o of live)
    for (const it of o.items ?? []) {
      const key = it.productId ?? it.name;
      const p = prod.get(key) ?? { name: it.name, qty: 0, revenue: 0 };
      p.qty += it.qty ?? 0;
      p.revenue += (it.unitPrice ?? it.price ?? 0) * (it.qty ?? 0);
      prod.set(key, p);
    }
  const top = [...prod.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 5);

  const awaitingPayment = live.filter((o) => (o.paymentMethodId ?? "cod") !== "cod" && !o.isPaid).length;
  const toShip = orders.filter((o) => o.statusKey === "confirmed").length;
  const pending = orders.filter((o) => o.statusKey === "pending").length;
  const total = live.reduce((s, o) => s + t(o), 0);
  return {
    daily,
    maxRevenue: Math.max(1, ...daily.map((d) => d.revenue)),
    thisWeek,
    prevWeek,
    change,
    top,
    awaitingPayment,
    toShip,
    pending,
    avgOrder: live.length ? Math.round(total / live.length) : 0,
    paidCount: live.filter((o) => o.isPaid).length,
    half,
  };
}
