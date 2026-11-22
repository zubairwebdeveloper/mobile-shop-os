import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { referenceSuffix } from "@/lib/orders/build-order";
import { canRepairTransition } from "@/lib/shop/repair-status";
import { MAX_OPEN_TICKETS, MAX_TICKET_MESSAGES } from "@/lib/shop/ticket-status";
import { canTradeInTransition } from "@/lib/shop/tradein-status";
import { warrantyStatus } from "@/lib/shop/warranty";
import { toIso } from "@/lib/orders/order-view";
import { AdminDataError } from "@/services/server/admin-data";

// Customer-facing mutations. Har function `uid` (verified token se) par chalta hai; client se
// aane wala koi userId kabhi nahi manta. Errors AdminDataError (user-safe message) hain.
const need = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "The store backend is not configured yet.");
};
const ymd = () => new Date().toISOString().slice(0, 10).replaceAll("-", "");

// "Ali Khan" -> "Ali K." (public review par poora naam nahi)
export function publicName(displayName, email = "") {
  const parts = String(displayName || email.split("@")[0] || "Customer").trim().split(/\s+/);
  const first = parts[0].slice(0, 20);
  return parts.length > 1 ? `${first} ${parts[parts.length - 1][0].toUpperCase()}.` : first;
}

// ---------------- Reviews ----------------
export async function saveReview(uid, { displayName, email }, d) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const orders = await col("orders").where("userId", "==", uid).where("tenantId", "==", db.id).get();
  const bought = orders.docs.some((o) => o.data().status === "delivered" && o.data().items?.some((i) => i.productId === d.productId));
  if (!bought) throw new AdminDataError("NOT_ELIGIBLE", "You can review a product after your order for it is delivered.");

  const prod = await col("products").doc(d.productId).get();
  if (!prod.exists || prod.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Product not found.");

  const ref = col("reviews").doc(`${uid}_${d.productId}`);
  const existing = await ref.get();
  await ref.set({
    tenantId: db.id,
    userId: uid,
    productId: d.productId,
    productName: prod.data().name,
    authorName: publicName(displayName, email),
    rating: d.rating,
    title: d.title,
    text: d.text,
    verified: true,
    // Admin ne hide kiya ho to edit se wapas visible nahi hota.
    status: existing.exists && existing.data().status === "hidden" ? "hidden" : "approved",
    createdAt: existing.exists ? existing.data().createdAt : FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function deleteReview(uid, productId) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  await col("reviews").doc(`${uid}_${productId}`).delete();
}

// ---------------- Support tickets ----------------
export async function createTicket(uid, { displayName, email }, d) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const open = await col("tickets").where("userId", "==", uid).where("status", "in", ["open", "answered"]).get();
  if (open.size >= MAX_OPEN_TICKETS) throw new AdminDataError("TOO_MANY", `You already have ${MAX_OPEN_TICKETS} open tickets. Please wait for a reply or close one.`);
  const ref = col("tickets").doc();
  await ref.set({
    tenantId: db.id, userId: uid, email: email ?? "", customerName: displayName ?? "",
    reference: `TK-${ymd()}-${referenceSuffix(ref.id)}`,
    subject: d.subject, category: d.category, orderReference: d.orderReference ?? "",
    status: "open", messages: [{ from: "customer", text: d.message, at: Timestamp.now() }],
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  return { ticketId: ref.id };
}

export async function replyTicket(uid, { ticketId, message }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const ref = col("tickets").doc(ticketId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().userId !== uid) throw new AdminDataError("NOT_FOUND", "Ticket not found.");
    const t = snap.data();
    if (t.status === "closed") throw new AdminDataError("CLOSED", "This ticket is closed. Please open a new one.");
    if ((t.messages ?? []).length >= MAX_TICKET_MESSAGES) throw new AdminDataError("TOO_LONG", "This conversation is too long. Please open a new ticket.");
    tx.update(ref, { messages: FieldValue.arrayUnion({ from: "customer", text: message, at: Timestamp.now() }), status: "open", updatedAt: FieldValue.serverTimestamp() });
  });
}

export async function closeTicket(uid, { ticketId }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const ref = col("tickets").doc(ticketId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().userId !== uid) throw new AdminDataError("NOT_FOUND", "Ticket not found.");
  await ref.update({ status: "closed", updatedAt: FieldValue.serverTimestamp() });
}

// ---------------- Repair booking ----------------
export async function bookRepair(uid, d) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const pending = await col("repairs").where("userId", "==", uid).where("status", "==", "requested").get();
  if (pending.size >= 5) throw new AdminDataError("TOO_MANY", "You already have several repair bookings waiting. Please wait for the shop to receive them.");

  let warrantyClaim = false;
  if (d.imei) {
    const w = await col("warranties").doc(d.imei).get();
    // Sirf apni device ki warranty claim ho sakti hai.
    warrantyClaim = w.exists && w.data().tenantId === db.id && w.data().userId === uid &&
      warrantyStatus(toIso(w.data().endsAt), new Date(), w.data().voided) === "active";
  }
  const ref = col("repairs").doc();
  await ref.set({
    tenantId: db.id, userId: uid, reference: `RP-${ymd()}-${referenceSuffix(ref.id)}`,
    customerName: d.customerName, phone: d.phone, deviceModel: d.deviceModel, imei: d.imei ?? "", issue: d.issue,
    estimate: 0, warrantyClaim, charge: 0, status: "requested",
    history: [{ status: "requested", at: Timestamp.now(), note: "Booked online" }],
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  return { warrantyClaim };
}

export async function cancelRepair(uid, { repairId }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const ref = col("repairs").doc(repairId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().userId !== uid) throw new AdminDataError("NOT_FOUND", "Repair not found.");
    if (!canRepairTransition(snap.data().status, "cancelled") || snap.data().status !== "requested") {
      throw new AdminDataError("INVALID_STATE", "Only repairs that the shop has not received yet can be cancelled online.");
    }
    tx.update(ref, { status: "cancelled", history: FieldValue.arrayUnion({ status: "cancelled", at: Timestamp.now(), note: "Cancelled by customer" }), updatedAt: FieldValue.serverTimestamp() });
  });
}

// ---------------- Trade-in ----------------
export async function submitTradeIn(uid, d) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const open = await col("tradeIns").where("userId", "==", uid).where("status", "in", ["submitted", "offered"]).get();
  if (open.size >= 3) throw new AdminDataError("TOO_MANY", "You already have trade-in requests in progress.");
  const ref = col("tradeIns").doc();
  await ref.set({
    tenantId: db.id, userId: uid, reference: `TI-${ymd()}-${referenceSuffix(ref.id)}`,
    brand: d.brand, model: d.model, storage: d.storage ?? null, condition: d.condition, imei: d.imei ?? "",
    hasBox: d.hasBox, notes: d.notes ?? "", expectedPrice: d.expectedPrice ?? null, phone: d.phone,
    status: "submitted", offer: null, history: [{ status: "submitted", at: Timestamp.now(), note: "" }],
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function respondTradeIn(uid, { tradeInId, decision }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const to = decision === "accept" ? "accepted" : "declined";
  const ref = col("tradeIns").doc(tradeInId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().userId !== uid) throw new AdminDataError("NOT_FOUND", "Trade-in request not found.");
    if (!canTradeInTransition(snap.data().status, to, "customer")) throw new AdminDataError("INVALID_STATE", "There is no offer to respond to.");
    tx.update(ref, { status: to, history: FieldValue.arrayUnion({ status: to, at: Timestamp.now(), note: "" }), updatedAt: FieldValue.serverTimestamp() });
  });
}
