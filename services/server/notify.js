import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { notificationDoc } from "@/lib/shop/notify";

// `db` = tenant-scoped db (scopedDb/tdb). writer = Firestore transaction ya batch (jis ke paas .set ho).
// Dusre writes ke saath hi commit hota hai.
export function queueNotification(db, writer, userId, { type, title, body, link }) {
  if (!userId) return;
  const ref = db.collection("notifications").doc();
  writer.set(ref, notificationDoc({ tenantId: db.id, userId, type, title, body, link, createdAt: FieldValue.serverTimestamp() }));
}

// Transaction ke andar: user ne order updates band kiye hon to false (default true).
export async function wantsOrderUpdates(db, tx, userId) {
  if (!userId) return false;
  const snap = await tx.get(db.collection("users").doc(userId));
  return snap.exists ? snap.data().prefs?.orderUpdates !== false : true;
}
