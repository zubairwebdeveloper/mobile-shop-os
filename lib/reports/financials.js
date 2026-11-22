// Pure financial summary. Inputs plain arrays, koi Firestore nahi (test ho sakta hai).
//   orders:   [{ id, statusKey, createdAt(ISO), totals:{total}, items:[{productId, qty}] }]
//   costs:    Map(orderId -> cogs)   (orderCosts snapshots; purane orders ke liye fallback niche)
//   avgCost:  Map(productId -> avgCost)  (fallback + inventory value)
//   purchases:[{ total, createdAt }]   repairs: [{ statusKey, charge, updatedAt }]
//   stock:    Map(productId -> stock)
export function computeFinancials({ orders, costs = new Map(), avgCost = new Map(), purchases = [], repairs = [], stock = new Map() }) {
  const delivered = orders.filter((o) => o.statusKey === "delivered");
  const open = orders.filter((o) => ["pending", "confirmed", "shipped"].includes(o.statusKey));

  const cogsOf = (o) =>
    costs.has(o.id) ? costs.get(o.id) : o.items.reduce((s, i) => s + i.qty * (avgCost.get(i.productId) ?? 0), 0);

  const salesRevenue = delivered.reduce((s, o) => s + (o.totals?.total ?? 0), 0);
  const cogs = delivered.reduce((s, o) => s + cogsOf(o), 0);
  const repairRevenue = repairs.filter((r) => r.statusKey === "delivered").reduce((s, r) => s + (r.charge ?? 0), 0);
  const revenue = salesRevenue + repairRevenue;
  const grossProfit = revenue - cogs;

  let inventoryValue = 0;
  for (const [id, qty] of stock) inventoryValue += qty * (avgCost.get(id) ?? 0);

  // Din ke hisaab se revenue (chart ke liye): YYYY-MM-DD (UTC).
  const daily = new Map();
  for (const o of delivered) {
    const day = o.createdAt.slice(0, 10);
    daily.set(day, (daily.get(day) ?? 0) + (o.totals?.total ?? 0));
  }

  return {
    salesRevenue,
    repairRevenue,
    revenue,
    cogs,
    grossProfit,
    marginPct: revenue > 0 ? Math.round((grossProfit / revenue) * 1000) / 10 : 0,
    purchaseSpend: purchases.reduce((s, p) => s + (p.total ?? 0), 0),
    inventoryValue,
    outstandingCod: open.filter((o) => o.statusKey === "shipped").reduce((s, o) => s + (o.totals?.total ?? 0), 0),
    openOrders: open.length,
    deliveredOrders: delivered.length,
    daily: [...daily.entries()].sort((a, b) => a[0].localeCompare(b[0])),
  };
}
