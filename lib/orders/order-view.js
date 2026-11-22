// Firestore order document (ya server response) -> UI shape. Timestamp / Date / ISO sab handle hota hai.
const STATUS_LABELS = {
  pending: "Pending confirmation",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

import { paymentLabel, paymentStatusLabel } from "@/lib/payments/methods";

export function toIso(v) {
  if (!v) return new Date(0).toISOString();
  if (typeof v === "string") return v;
  if (typeof v.toDate === "function") return v.toDate().toISOString();
  if (v instanceof Date) return v.toISOString();
  if (typeof v.seconds === "number") return new Date(v.seconds * 1000).toISOString();
  return new Date(0).toISOString();
}

export function orderToView(id, d) {
  return {
    id,
    reference: d.reference,
    createdAt: toIso(d.createdAt),
    status: STATUS_LABELS[d.status] ?? d.status,
    paymentMethod: paymentLabel(d.paymentMethod),
    paymentMethodId: d.paymentMethod ?? "cod",
    paymentRef: d.paymentRef ?? "",
    paymentStatus: paymentStatusLabel(d.paymentMethod, d.paymentStatus),
    isPaid: d.paymentStatus === "paid",
    customer: d.customer,
    address: d.address,
    notes: d.notes ?? "",
    couponCode: d.couponCode ?? null,
    items: d.items,
    totals: d.totals,
    source: "server",
  };
}
