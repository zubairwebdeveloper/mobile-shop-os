import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { orderToView } from "@/lib/orders/order-view";
import { movementDoc } from "@/lib/shop/movement";
import { STATUS_LABELS, canTransition } from "@/lib/orders/status";
import { AdminDataError } from "@/lib/admin/errors";
import { getAllProducts } from "@/services/catalog";
import { slugify } from "@/lib/catalog/taxonomy";
import { categoryShape } from "@/services/server/categories";
import { queueNotification, wantsOrderUpdates } from "@/services/server/notify";

import { buildDashboard } from "@/lib/reports/dashboard";

export const LOW_STOCK = 5;

export { AdminDataError };

const requireBackend = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured, so changes cannot be saved.");
};

// Admin ko draft products bhi dikhte hain, isliye status filter nahi lagta.
export async function listAdminProducts() {
  if (!isAdminConfigured) {
    return getAllProducts().map((p) => ({ ...p, status: "active", source: "mock" }));
  }
  const db = await tdb();
  const [products, inventory] = await Promise.all([
    db.collection("products").where("tenantId", "==", db.id).get(),
    db.collection("inventory").where("tenantId", "==", db.id).get(),
  ]);
  const stock = new Map(inventory.docs.map((d) => [d.id, d.data().stock ?? 0]));
  return products.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        slug: x.slug,
        name: x.name,
        brand: x.brand,
        category: x.category,
        basePrice: x.basePrice,
        compareAtPrice: x.compareAtPrice ?? null,
        brandName: x.brandName ?? "",
        condition: x.condition ?? "New",
        badge: x.badge ?? "",
        summary: x.summary ?? "",
        description: x.description ?? "",
        warranty: x.warranty ?? "",
        images: x.images ?? [],
        colors: x.colors?.length ? x.colors : [{ name: "Default", hex: "#1a1a2e" }],
        ramOptions: x.ramOptions ?? [],
        storageOptions: x.storageOptions ?? [],
        specs: x.specs ?? {},
        highlights: x.highlights ?? [],
        status: x.status ?? "draft",
        featured: !!x.featured,
        bestseller: !!x.bestseller,
        stock: stock.get(d.id) ?? 0,
        source: "firestore",
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function listAdminOrders(limit = 50) {
  const db = await tdb();
  if (!isAdminConfigured) return [];
  const snap = await db
    .collection("orders")
    .where("tenantId", "==", db.id)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  return snap.docs.map((d) => {
    const x = d.data();
    return { ...orderToView(d.id, x), statusKey: x.status, userId: x.userId, deviceAssignments: x.deviceAssignments ?? [] };
  });
}

export async function getAdminOverview() {
  const [products, orders] = await Promise.all([listAdminProducts(), listAdminOrders(200)]);
  const counted = orders.filter((o) => o.statusKey !== "cancelled");
  const byStatus = {};
  for (const o of orders) byStatus[o.statusKey] = (byStatus[o.statusKey] ?? 0) + 1;
  return {
    configured: isAdminConfigured,
    productCount: products.length,
    activeCount: products.filter((p) => p.status === "active").length,
    lowStock: products.filter((p) => p.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock).slice(0, 8),
    orderCount: orders.length,
    byStatus,
    revenue: counted.reduce((s, o) => s + (o.totals?.total ?? 0), 0),
    recentOrders: orders.slice(0, 5),
    dashboard: buildDashboard(orders),
  };
}

export async function updateAdminProduct(id, data) {
  requireBackend();
  const db = await tdb();
  const shape = await categoryShape(data.category);
  const productRef = db.collection("products").doc(id);
  const inventoryRef = db.collection("inventory").doc(id);
  await db.runTransaction(async (tx) => {
    const [snap, invSnap] = await Promise.all([tx.get(productRef), tx.get(inventoryRef)]);
    if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Product not found.");
    const before = invSnap.exists ? (invSnap.data().stock ?? 0) : 0;
    if (before !== data.stock) {
      tx.set(
        db.collection("stockMovements").doc(),
        movementDoc({
          tenantId: db.id,
          productId: id,
          productName: snap.data().name,
          type: "adjustment",
          delta: data.stock - before,
          balanceAfter: data.stock,
          reason: "Edited in products",
          createdAt: FieldValue.serverTimestamp(),
        }),
      );
    }
    tx.update(productRef, { ...productFields(data, shape), updatedAt: FieldValue.serverTimestamp() });
    tx.set(
      inventoryRef,
      { productId: id, tenantId: db.id, stock: data.stock, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
  });
}


// Form data -> Firestore fields (create aur update dono). Specs array -> object.
function productFields(data, shape = "phone") {
  const images = data.images.map((i) => i.url);
  return {
    name: data.name,
    brand: slugify(data.brand),
    brandName: data.brand.trim(),
    category: data.category,
    shape,
    condition: data.condition,
    basePrice: data.basePrice,
    compareAtPrice: data.compareAtPrice,
    badge: data.badge || null,
    summary: data.summary,
    description: data.description,
    warranty: data.warranty || null,
    images,
    image: images[0] ?? null,
    colors: data.colors,
    ramOptions: data.ramOptions,
    storageOptions: data.storageOptions,
    specs: Object.fromEntries(data.specs.map((x) => [x.key, x.value])),
    highlights: data.highlights.map((h) => h.text),
    featured: data.featured,
    bestseller: data.bestseller,
    status: data.status,
  };
}

// Naya product (+ inventory + opening stock movement) ek transaction mein. Slug tenant ke andar unique.
export async function createAdminProduct(data) {
  requireBackend();
  const db = await tdb();
  const slug = slugify(data.name);
  if (!slug) throw new AdminDataError("INVALID", "Enter a valid product name.");
  const shape = await categoryShape(data.category);
  const id = `p-${slug}`;
  const ref = db.collection("products").doc(id);
  const invRef = db.collection("inventory").doc(id);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists) throw new AdminDataError("EXISTS", "A product with this name already exists.");
    const now = FieldValue.serverTimestamp();
    tx.set(ref, {
      ...productFields(data, shape),
      tenantId: db.id,
      slug,
      rating: 0,
      reviewCount: 0,
      releasedAt: new Date().toISOString().slice(0, 10),
      createdAt: now,
      updatedAt: now,
    });
    tx.set(invRef, { productId: id, tenantId: db.id, stock: data.stock, updatedAt: now });
    if (data.stock > 0) {
      tx.set(
        db.collection("stockMovements").doc(),
        movementDoc({ tenantId: db.id, productId: id, productName: data.name, type: "adjustment", delta: data.stock, balanceAfter: data.stock, reason: "Opening stock", createdAt: now }),
      );
    }
  });
  return { id };
}

// Product delete: product + inventory doc. Purane orders mein naam/price ka snapshot rehta hai.
export async function deleteAdminProduct(id) {
  requireBackend();
  const db = await tdb();
  const ref = db.collection("products").doc(id);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Product not found.");
    tx.delete(ref);
    tx.delete(db.collection("inventory").doc(id));
  });
}

// Online payment (bank/Easypaisa/JazzCash) verify karke paid/unpaid mark karna.
export async function setAdminOrderPaid(orderId, paid) {
  requireBackend();
  const db = await tdb();
  const ref = db.collection("orders").doc(orderId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Order not found.");
  if (snap.data().status === "cancelled") throw new AdminDataError("CANCELLED", "A cancelled order cannot be marked paid.");
  await ref.update({ paymentStatus: paid ? "paid" : "unpaid", paidAt: paid ? FieldValue.serverTimestamp() : FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
}

// Status change; cancel par stock wapas inventory mein jata hai (ek hi dafa, transaction ke andar).
export async function updateAdminOrderStatus(orderId, nextStatus) {
  requireBackend();
  const db = await tdb();
  const ref = db.collection("orders").doc(orderId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Order not found.");
    const order = snap.data();
    const notifyCustomer = await wantsOrderUpdates(db, tx, order.userId); // reads writes se pehle
    if (!canTransition(order.status, nextStatus)) {
      throw new AdminDataError("INVALID_TRANSITION", `An order cannot move from ${order.status} to ${nextStatus}.`);
    }
    const patch = {
      status: nextStatus,
      statusHistory: FieldValue.arrayUnion({ status: nextStatus, at: Timestamp.now() }),
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (nextStatus === "delivered" && (order.paymentMethod ?? "cod") === "cod") patch.paymentStatus = "paid"; // COD: delivery par cash mil gaya (online: admin verify karta hai)
    if (nextStatus === "cancelled") {
      const qtyByProduct = new Map();
      const names = new Map();
      for (const i of order.items) {
        qtyByProduct.set(i.productId, (qtyByProduct.get(i.productId) ?? 0) + i.qty);
        names.set(i.productId, i.name);
      }
      const ids = [...qtyByProduct.keys()];
      const invDocs = await tx.getAll(...ids.map((pid) => db.collection("inventory").doc(pid)));
      ids.forEach((pid, idx) => {
        const qty = qtyByProduct.get(pid);
        const before = invDocs[idx].exists ? (invDocs[idx].data().stock ?? 0) : 0;
        tx.set(
          db.collection("inventory").doc(pid),
          { stock: FieldValue.increment(qty), updatedAt: FieldValue.serverTimestamp() },
          { merge: true },
        );
        tx.set(
          db.collection("stockMovements").doc(),
          movementDoc({
            tenantId: db.id,
            productId: pid,
            productName: names.get(pid),
            type: "cancel_restock",
            delta: qty,
            balanceAfter: before + qty,
            ref: order.reference,
            createdAt: FieldValue.serverTimestamp(),
          }),
        );
      });
      // Assigned IMEIs wapas stock mein; warranty void.
      for (const a of order.deviceAssignments ?? []) {
        tx.set(db.collection("devices").doc(a.imei), { status: "in_stock", orderId: null, soldAt: null, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        tx.set(db.collection("warranties").doc(a.imei), { voided: true, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      }
    }
    tx.update(ref, patch);
    if (notifyCustomer) {
      queueNotification(db, tx, order.userId, {
        type: "order",
        title: `Order ${order.reference}: ${STATUS_LABELS[nextStatus]}`,
        body: nextStatus === "shipped" ? "Your order is on its way. Keep cash ready for delivery." : "",
        link: `/account/orders/${encodeURIComponent(ref.id)}`,
      });
    }
  });
}

export async function updateAdminProductDescription(id, description) {
  const db = await tdb();
  requireBackend();
  const ref = db.collection("products").doc(id);
  const snap = await ref.get();
  if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Product not found.");
  await ref.update({ description, updatedAt: FieldValue.serverTimestamp() });
}

// AI description generator ke liye: draft products bhi (admin ko dikhte hain).
export async function getAdminProductForAi(id) {
  const db = await tdb();
  if (!isAdminConfigured) return getAllProducts().find((p) => p.id === id) ?? null;
  const snap = await db.collection("products").doc(id).get();
  if (!snap.exists || snap.data().tenantId !== db.id) return null;
  const { mapProduct } = await import("@/services/server/catalog");
  return mapProduct(snap, 0);
}
