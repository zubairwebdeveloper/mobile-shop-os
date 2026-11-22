import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { toIso } from "@/lib/orders/order-view";
import { MAX_TICKET_MESSAGES } from "@/lib/shop/ticket-status";
import { TRADEIN_LABELS, canTradeInTransition } from "@/lib/shop/tradein-status";
import { AdminDataError } from "@/services/server/admin-data";
import { queueNotification } from "@/services/server/notify";

// Admin side of Phase 08: support tickets, trade-ins, review moderation.
const need = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured, so changes cannot be saved.");
};
const list = async (name, limit = 100) => {
  const db = await tdb();
  const col = (n) => db.collection(n);
  if (!isAdminConfigured) return [];
  const snap = await col(name).where("tenantId", "==", db.id).orderBy("createdAt", "desc").limit(limit).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};
const iso = (v) => (v ? toIso(v) : null);

export async function listTickets() {
  return (await list("tickets")).map((t) => ({
    id: t.id, reference: t.reference, subject: t.subject, category: t.category, status: t.status,
    customerName: t.customerName ?? "", email: t.email ?? "", orderReference: t.orderReference ?? "",
    createdAt: iso(t.createdAt), updatedAt: iso(t.updatedAt),
    messages: (t.messages ?? []).map((m) => ({ from: m.from, text: m.text, at: iso(m.at) })),
  }));
}

export async function staffReplyTicket({ ticketId, message }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const ref = col("tickets").doc(ticketId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Ticket not found.");
    const t = snap.data();
    if (t.status === "closed") throw new AdminDataError("CLOSED", "This ticket is closed.");
    if ((t.messages ?? []).length >= MAX_TICKET_MESSAGES) throw new AdminDataError("TOO_LONG", "This conversation is too long.");
    tx.update(ref, { messages: FieldValue.arrayUnion({ from: "staff", text: message, at: Timestamp.now() }), status: "answered", updatedAt: FieldValue.serverTimestamp() });
    queueNotification(db, tx, t.userId, { type: "support", title: `Reply on ${t.reference}`, body: message.slice(0, 120), link: "/account/support" });
  });
}

export async function staffCloseTicket(ticketId) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const ref = col("tickets").doc(ticketId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Ticket not found.");
  await ref.update({ status: "closed", updatedAt: FieldValue.serverTimestamp() });
}

export async function listTradeIns() {
  return (await list("tradeIns")).map((t) => ({
    id: t.id, reference: t.reference, brand: t.brand, model: t.model, storage: t.storage ?? null, condition: t.condition,
    imei: t.imei ?? "", hasBox: !!t.hasBox, notes: t.notes ?? "", expectedPrice: t.expectedPrice ?? null, phone: t.phone,
    statusKey: t.status, offer: t.offer ?? null, offerNote: t.offerNote ?? "", createdAt: iso(t.createdAt),
  }));
}

async function moveTradeIn(tradeInId, to, patch, note) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const ref = col("tradeIns").doc(tradeInId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Trade-in request not found.");
    const t = snap.data();
    if (!canTradeInTransition(t.status, to, "staff")) throw new AdminDataError("INVALID_TRANSITION", `A trade-in cannot move from ${t.status} to ${to}.`);
    tx.update(ref, { ...patch, status: to, history: FieldValue.arrayUnion({ status: to, at: Timestamp.now(), note: note ?? "" }), updatedAt: FieldValue.serverTimestamp() });
    queueNotification(db, tx, t.userId, { type: "tradein", title: `Trade-in ${t.reference}: ${TRADEIN_LABELS[to]}`, body: note ?? "", link: "/account/trade-in" });
  });
}

export const makeTradeInOffer = ({ tradeInId, offer, note }) => moveTradeIn(tradeInId, "offered", { offer, offerNote: note ?? "" }, note);
export const updateTradeInStatus = ({ tradeInId, status, note }) => moveTradeIn(tradeInId, status, {}, note);

export async function listAllReviews() {
  return (await list("reviews")).map((r) => ({
    id: r.id, productName: r.productName, authorName: r.authorName, rating: r.rating, title: r.title, text: r.text,
    status: r.status, createdAt: iso(r.createdAt),
  }));
}

export async function moderateReview({ reviewId, status }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  need();
  const ref = col("reviews").doc(reviewId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Review not found.");
  // saveReview hidden status ko preserve karta hai, isliye customer edit se review wapas nahi aata.
  await ref.update({ status, updatedAt: FieldValue.serverTimestamp() });
}
