import { getDoc, getDocs, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { tcol, tdoc } from "@/services/firebase/tenant-path";
import { orderToView, toIso } from "@/lib/orders/order-view";
import { warrantyStatus } from "@/lib/shop/warranty";

// Customer ke apne records. Queries sirf `userId ==` (equality) hain taake extra composite index
// na chahiye; sorting browser mein hoti hai (har customer ki list chhoti hai).
const mine = (name, uid) => getDocs(query(tcol(name), where("userId", "==", uid)));
const byNewest = (a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
const stamp = (v) => (v ? toIso(v) : null);
const history = (h = []) => h.map((x) => ({ status: x.status, note: x.note ?? "", at: stamp(x.at) }));

export async function getMyOrder(uid, orderId) {
  const snap = await getDoc(tdoc("orders", orderId));
  if (!snap.exists() || snap.data().userId !== uid) return null;
  const d = snap.data();
  return {
    ...orderToView(snap.id, d),
    statusKey: d.status,
    statusHistory: (d.statusHistory ?? []).map((h) => ({ status: h.status, at: stamp(h.at) })),
    deviceAssignments: d.deviceAssignments ?? [],
  };
}

export async function listMyReviews(uid) {
  const snap = await mine("reviews", uid);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data(), createdAt: stamp(d.data().createdAt), updatedAt: stamp(d.data().updatedAt) }))
    .sort(byNewest);
}

export async function listMyWarranties(uid) {
  const snap = await mine("warranties", uid);
  const now = new Date();
  return snap.docs
    .map((d) => {
      const w = d.data();
      return {
        id: d.id, imei: w.imei, productName: w.productName, orderReference: w.orderReference, orderId: w.orderId,
        startAt: stamp(w.startAt), endsAt: stamp(w.endsAt), createdAt: stamp(w.createdAt),
        status: warrantyStatus(stamp(w.endsAt), now, w.voided),
      };
    })
    .sort(byNewest);
}

export async function listMyRepairs(uid) {
  const snap = await mine("repairs", uid);
  return snap.docs
    .map((d) => {
      const r = d.data();
      return {
        id: d.id, reference: r.reference, deviceModel: r.deviceModel, imei: r.imei ?? "", issue: r.issue, statusKey: r.status,
        estimate: r.estimate ?? 0, charge: r.charge ?? 0, warrantyClaim: !!r.warrantyClaim, createdAt: stamp(r.createdAt),
        history: history(r.history),
      };
    })
    .sort(byNewest);
}

export async function listMyTickets(uid) {
  const snap = await mine("tickets", uid);
  return snap.docs
    .map((d) => {
      const t = d.data();
      return {
        id: d.id, reference: t.reference, subject: t.subject, category: t.category, status: t.status,
        createdAt: stamp(t.createdAt), updatedAt: stamp(t.updatedAt),
        messages: (t.messages ?? []).map((m) => ({ from: m.from, text: m.text, at: stamp(m.at) })),
      };
    })
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}

export async function listMyTradeIns(uid) {
  const snap = await mine("tradeIns", uid);
  return snap.docs
    .map((d) => {
      const t = d.data();
      return {
        id: d.id, reference: t.reference, brand: t.brand, model: t.model, storage: t.storage, condition: t.condition,
        statusKey: t.status, offer: t.offer ?? null, offerNote: t.offerNote ?? "", expectedPrice: t.expectedPrice ?? null,
        createdAt: stamp(t.createdAt), history: history(t.history),
      };
    })
    .sort(byNewest);
}

export async function listMyNotifications(uid) {
  const snap = await mine("notifications", uid);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data(), createdAt: stamp(d.data().createdAt) }))
    .sort(byNewest)
    .slice(0, 50);
}

export const markNotificationRead = (id) => updateDoc(tdoc("notifications", id), { read: true });

// Header bell: unread count realtime.
export function watchUnreadCount(uid, onCount, onError) {
  const q = query(tcol("notifications"), where("userId", "==", uid), where("read", "==", false));
  return onSnapshot(q, (snap) => onCount(snap.size), onError);
}
