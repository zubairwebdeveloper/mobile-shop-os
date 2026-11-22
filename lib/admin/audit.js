import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";

// Immutable audit log: sirf Admin SDK se likha jata hai (rules client ko poori tarah deny karte hain).
// Input ki values (passwords, tokens, personal data) kabhi nahi; sirf action naam, actor aur target id.
const ID_KEYS = ["orderId", "productId", "repairId", "ticketId", "tradeInId", "reviewId", "imei", "uid", "supplierId", "purchaseId"];

export const auditTarget = (input) => {
  if (!input || typeof input !== "object") return "";
  for (const k of ID_KEYS) if (typeof input[k] === "string") return `${k}:${input[k].slice(0, 64)}`;
  return "";
};

export async function writeAudit({ session, action, target = "", ok = true, note = "" }) {
  if (!isAdminConfigured) return;
  try {
    const db = await tdb();
    await db.collection("auditLogs").add({
      tenantId: db.id,
      actorUid: session?.uid ?? "",
      actorEmail: session?.email ?? "",
      role: session?.role ?? "",
      action: String(action).slice(0, 80),
      target: String(target).slice(0, 120),
      ok,
      note: String(note).slice(0, 200),
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (e) {
    // Audit fail hone se kaam nahi rukta, magar log zaroor hota hai.
    console.error("[audit] write failed", e);
  }
}
