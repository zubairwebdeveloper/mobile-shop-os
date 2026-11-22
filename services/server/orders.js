import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { tdb } from "@/lib/tenant/db";
import { OrderError, buildOrder } from "@/lib/orders/build-order";
import { orderToView } from "@/lib/orders/order-view";
import { movementDoc } from "@/lib/shop/movement";
import { currentPlan, currentTenant } from "@/lib/tenant/context";
import { normalizePayments } from "@/lib/payments/methods";
import { monthKey } from "@/lib/saas/plans";
import { mapProduct } from "@/services/server/catalog";

// Order ek Firestore transaction mein banta hai:
//   1) idempotency: doc id = uid_clientRequestId, dobara aaye to wahi order wapas milta hai
//   2) products + inventory + coupon server se padhe jate hain (client ki prices ignore)
//   3) stock check, inventory decrement, order write - sab ya kuch nahi
export async function createOrder(uid, request) {
  const db = await tdb();
  const plan = await currentPlan();
  if (!plan.active) throw new OrderError("SHOP_UNAVAILABLE", "This shop is not accepting orders right now.", 503);
  const method = request.paymentMethod ?? "cod";
  const payCfg = normalizePayments((await currentTenant()).payments);
  if (!payCfg[method]?.enabled) throw new OrderError("PAYMENT_METHOD", "That payment method is not available at this shop.", 400);
  const paymentRef = (request.paymentRef ?? "").trim();
  if (method !== "cod" && paymentRef.length < 4) throw new OrderError("PAYMENT_REF", "Enter the transaction ID / reference of your payment.", 400);
  const usageRef = db.collection("meta").doc(`usage_${monthKey()}`);
  const orderRef = db.collection("orders").doc(`${uid}_${request.clientRequestId}`);
  const productIds = [...new Set(request.items.map((i) => i.productId))];
  const productRefs = productIds.map((id) => db.collection("products").doc(id));
  const inventoryRefs = productIds.map((id) => db.collection("inventory").doc(id));
  const couponRef = request.couponCode
    ? db.collection("coupons").doc(request.couponCode.trim().toUpperCase())
    : null;

  return db.runTransaction(async (tx) => {
    const existing = await tx.get(orderRef);
    if (existing.exists) {
      const d = existing.data();
      return { order: orderToView(existing.id, d), duplicate: true };
    }

    // Plan limit: is mahine ke orders (duplicate/idempotent retry count nahi hota).
    const usageSnap = await tx.get(usageRef);
    const used = usageSnap.exists ? (usageSnap.data().orders ?? 0) : 0;
    if (used >= plan.limits.ordersPerMonth) {
      throw new OrderError("SHOP_LIMIT", "This shop cannot accept new orders right now. Please contact the shop.", 409);
    }

    const reads = await tx.getAll(...productRefs, ...inventoryRefs, ...(couponRef ? [couponRef] : []));
    const productDocs = reads.slice(0, productIds.length);
    const inventoryDocs = reads.slice(productIds.length, productIds.length * 2);
    const couponDoc = couponRef ? reads[reads.length - 1] : null;

    const products = new Map();
    productDocs.forEach((doc, i) => {
      const d = doc.exists ? doc.data() : null;
      if (!d || d.status !== "active" || d.tenantId !== db.id) return;
      const stock = inventoryDocs[i].exists ? inventoryDocs[i].data().stock : 0;
      products.set(doc.id, mapProduct(doc, stock));
    });

    let coupon = null;
    if (couponDoc?.exists) {
      const c = couponDoc.data();
      if (c.active !== false && c.tenantId === db.id) coupon = c;
    }

    const built = buildOrder({ request, products, coupon });
    const now = new Date();

    let cogs = 0;
    for (const [id, qty] of built.wanted) {
      const inv = inventoryDocs[productIds.indexOf(id)].data() ?? {};
      cogs += qty * (inv.avgCost ?? 0);
      tx.update(db.collection("inventory").doc(id), { stock: FieldValue.increment(-qty), updatedAt: FieldValue.serverTimestamp() });
      tx.set(
        db.collection("stockMovements").doc(),
        movementDoc({
          tenantId: db.id,
          productId: id,
          productName: products.get(id).name,
          type: "sale",
          delta: -qty,
          balanceAfter: (inv.stock ?? 0) - qty,
          ref: built.reference,
          createdAt: FieldValue.serverTimestamp(),
        }),
      );
    }
    // Cost customer ko nazar na aaye (orders owner-readable hain), isliye alag admin-only collection.
    tx.set(usageRef, { tenantId: db.id, orders: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(db.collection("orderCosts").doc(orderRef.id), { tenantId: db.id, orderId: orderRef.id, cogs, createdAt: FieldValue.serverTimestamp() });

    const doc = {
      userId: uid,
      tenantId: db.id,
      clientRequestId: request.clientRequestId,
      reference: built.reference,
      status: "pending",
      statusHistory: [{ status: "pending", at: Timestamp.now() }],
      paymentMethod: method,
      paymentRef: method === "cod" ? "" : paymentRef,
      paymentStatus: "unpaid",
      customer: request.customer,
      address: { ...request.address, postalCode: request.address.postalCode ?? "" },
      notes: request.notes ?? "",
      couponCode: built.couponCode,
      items: built.lines,
      totals: built.totals,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
    tx.set(orderRef, doc);

    return { order: orderToView(orderRef.id, { ...doc, createdAt: now.toISOString() }), duplicate: false };
  });
}

export { OrderError };
