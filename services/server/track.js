import "server-only";
import { tdb } from "@/lib/tenant/db";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { orderToView, toIso } from "@/lib/orders/order-view";
import { phoneMatches } from "@/lib/orders/track";

// Reference + phone dono match hon to limited view; warna null (customer ko wajah nahi batate).
export async function trackOrder(reference, phone) {
  if (!isAdminConfigured) return { unavailable: true };
  const db = await tdb();
  const snap = await db.collection("orders").where("reference", "==", reference).get();
  const doc = snap.docs.find((d) => d.data().tenantId === db.id && phoneMatches(d.data().customer?.phone, phone));
  if (!doc) return null;
  const d = doc.data();
  const view = orderToView(doc.id, d);
  return {
    reference: d.reference,
    createdAt: view.createdAt,
    statusKey: d.status,
    history: (d.statusHistory ?? []).map((h) => ({ status: h.status, at: toIso(h.at) })),
    items: (d.items ?? []).map((i) => ({ name: i.name, qty: i.qty })),
    total: d.totals?.total ?? 0,
    paymentMethod: view.paymentMethod,
    paymentStatus: view.paymentStatus,
    city: d.address?.city ?? "",
  };
}
