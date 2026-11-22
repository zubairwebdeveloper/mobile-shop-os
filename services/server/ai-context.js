import "server-only";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { STATUS_LABELS } from "@/lib/orders/status";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from "@/lib/constants/commerce";
import { currentSite } from "@/lib/tenant/current-site";
import { toIso } from "@/lib/orders/order-view";
import { getSiteFaqs } from "@/services/server/content";

export async function getStorePolicyFacts() {
  const SITE = await currentSite();
  const faqs = await getSiteFaqs();
  return `STORE FACTS (shop: ${SITE.name}):
- Payment: Cash on Delivery only (online payment is not available yet).
- Delivery fee Rs. ${SHIPPING_FEE}; free delivery on orders above Rs. ${FREE_SHIPPING_THRESHOLD}.
- Warranty: 12 months per device, linked to its IMEI, starting from the sale date.
- Contact: ${SITE.contact.phone}, ${SITE.contact.email} (contact page: /contact).
FAQ:
${faqs
  .map((f) => `Q: ${f.q}\nA: ${f.a}`)
  .join("\n")}`;
}

// Sirf logged-in user ke apne orders, aur sirf safe fields (status, tareekh, items, total).
// Address / phone / email AI ko kabhi nahi jate.
export async function getOwnOrderFacts(uid) {
  const db = await tdb();
  if (!isAdminConfigured || !uid) return { text: "", prices: [] };
  const snap = await db
    .collection("orders")
    .where("userId", "==", uid)
    .where("tenantId", "==", db.id)
    .orderBy("createdAt", "desc")
    .limit(3)
    .get();
  if (snap.empty) return { text: "CUSTOMER ORDERS: none yet.", prices: [] };
  const prices = [];
  const lines = snap.docs.map((d) => {
    const o = d.data();
    prices.push(o.totals?.total);
    const items = (o.items ?? []).map((i) => `${i.name} x${i.qty}`).join(", ");
    return `${o.reference} | ${STATUS_LABELS[o.status] ?? o.status} | ${toIso(o.createdAt).slice(0, 10)} | ${items} | total Rs. ${o.totals?.total}`;
  });
  return { text: `CUSTOMER ORDERS (this customer's own, newest first):\n${lines.join("\n")}`, prices: prices.filter(Number.isFinite) };
}

// ---------------- Admin AI context (sirf server-computed numbers) ----------------
import { getAdminOverview } from "@/services/server/admin-data";
import { getFinancialReport } from "@/services/server/shop-data";
import { formatPrice } from "@/lib/utils/format";

export async function getAdminFacts(days = 30) {
  const [o, r] = await Promise.all([getAdminOverview(), getFinancialReport(days)]);
  const facts = {
    periodDays: days,
    orders: o.orderCount,
    openOrders: r.openOrders,
    deliveredOrders: r.deliveredOrders,
    revenue: r.revenue,
    cogs: r.cogs,
    grossProfit: r.grossProfit,
    marginPct: r.marginPct,
    purchaseSpend: r.purchaseSpend,
    inventoryValue: r.inventoryValue,
    outstandingCod: r.outstandingCod,
    productCount: o.productCount,
    lowStock: o.lowStock.map((p) => ({ name: p.name, stock: p.stock })),
    statusCounts: o.byStatus,
  };
  const text = `STORE NUMBERS (last ${days} days, computed by the server):
- Orders total ${facts.orders}, open ${facts.openOrders}, delivered ${facts.deliveredOrders}
- Revenue ${formatPrice(facts.revenue)}, cost of goods ${formatPrice(facts.cogs)}, gross profit ${formatPrice(facts.grossProfit)} (margin ${facts.marginPct}%)
- Purchases ${formatPrice(facts.purchaseSpend)}, inventory value ${formatPrice(facts.inventoryValue)}, COD still to collect ${formatPrice(facts.outstandingCod)}
- Order status counts: ${JSON.stringify(facts.statusCounts)}
- Low stock: ${facts.lowStock.map((p) => `${p.name} (${p.stock})`).join(", ") || "none"}`;
  return { facts, text, configured: r.configured };
}
