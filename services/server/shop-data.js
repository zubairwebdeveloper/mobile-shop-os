import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";
import { orderToView, toIso } from "@/lib/orders/order-view";
import { referenceSuffix } from "@/lib/orders/build-order";
import { computeFinancials } from "@/lib/reports/financials";
import { weightedAvgCost } from "@/lib/shop/avg-cost";
import { movementDoc } from "@/lib/shop/movement";
import { REPAIR_LABELS, canRepairTransition } from "@/lib/shop/repair-status";
import { DEFAULT_WARRANTY_MONTHS, addMonths, warrantyStatus } from "@/lib/shop/warranty";
import { AdminDataError, LOW_STOCK } from "@/services/server/admin-data";
import { queueNotification } from "@/services/server/notify";

const requireBackend = () => {
  if (!isAdminConfigured) throw new AdminDataError("NOT_CONFIGURED", "Firebase Admin is not configured, so changes cannot be saved.");
};
const tenantList = async (name, limit = 100) => {
  const db = await tdb();
  const col = (n) => db.collection(n);
  if (!isAdminConfigured) return [];
  const snap = await col(name).where("tenantId", "==", db.id).orderBy("createdAt", "desc").limit(limit).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};
const iso = (v) => (v ? toIso(v) : null);
const ymd = () => new Date().toISOString().slice(0, 10).replaceAll("-", "");

// ---------------- Suppliers ----------------
export async function listSuppliers() {
  return (await tenantList("suppliers", 200)).map((s) => ({
    id: s.id, name: s.name, phone: s.phone ?? "", email: s.email ?? "", address: s.address ?? "", notes: s.notes ?? "",
  }));
}

export async function createSupplier(data) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  requireBackend();
  await col("suppliers").add({
    tenantId: db.id,
    name: data.name,
    phone: data.phone ?? "",
    email: data.email ?? "",
    address: data.address ?? "",
    notes: data.notes ?? "",
    createdAt: FieldValue.serverTimestamp(),
  });
}

// ---------------- Purchases (stock in) ----------------
export async function listPurchases() {
  return (await tenantList("purchases", 50)).map((p) => ({
    id: p.id, reference: p.reference, supplierName: p.supplierName, total: p.total, items: p.items, createdAt: iso(p.createdAt),
  }));
}

// Ek transaction: stock barhta hai, weighted avg cost update, stock history, aur IMEI devices register.
export async function createPurchase(data) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  requireBackend();
  const d = db;
  const productIds = [...new Set(data.items.map((i) => i.productId))];
  const allImeis = data.items.flatMap((i) => i.imeis);
  const supplierRef = col("suppliers").doc(data.supplierId);
  const productRefs = productIds.map((id) => col("products").doc(id));
  const invRefs = productIds.map((id) => col("inventory").doc(id));
  const deviceRefs = allImeis.map((m) => col("devices").doc(m));
  const purchaseRef = col("purchases").doc();

  return d.runTransaction(async (tx) => {
    const reads = await tx.getAll(supplierRef, ...productRefs, ...invRefs, ...deviceRefs);
    const supplier = reads[0];
    const prods = reads.slice(1, 1 + productIds.length);
    const invs = reads.slice(1 + productIds.length, 1 + 2 * productIds.length);
    const devs = reads.slice(1 + 2 * productIds.length);

    if (!supplier.exists || supplier.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Supplier not found.");
    const names = new Map();
    const state = new Map();
    productIds.forEach((id, i) => {
      if (!prods[i].exists || prods[i].data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", `Product ${id} not found.`);
      names.set(id, prods[i].data().name);
      const inv = invs[i].exists ? invs[i].data() : {};
      state.set(id, { stock: inv.stock ?? 0, avgCost: inv.avgCost ?? 0 });
    });
    const dup = devs.find((x) => x.exists);
    if (dup) throw new AdminDataError("DUPLICATE_IMEI", `IMEI ${dup.id} is already registered.`);

    const reference = data.reference?.trim() || `PO-${ymd()}-${referenceSuffix(purchaseRef.id)}`;
    let total = 0;
    const movements = [];
    for (const it of data.items) {
      const s = state.get(it.productId);
      s.avgCost = weightedAvgCost(s.stock, s.avgCost, it.qty, it.unitCost);
      s.stock += it.qty;
      total += it.qty * it.unitCost;
      movements.push(
        movementDoc({
          tenantId: db.id, productId: it.productId, productName: names.get(it.productId), type: "purchase",
          delta: it.qty, balanceAfter: s.stock, ref: reference, reason: `From ${supplier.data().name}`,
          createdAt: FieldValue.serverTimestamp(),
        }),
      );
    }

    for (const [id, s] of state) {
      tx.set(col("inventory").doc(id), { productId: id, tenantId: db.id, stock: s.stock, avgCost: s.avgCost, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    movements.forEach((m) => tx.set(col("stockMovements").doc(), m));
    for (const it of data.items) {
      for (const imei of it.imeis) {
        tx.set(col("devices").doc(imei), {
          tenantId: db.id, imei, serial: "", productId: it.productId, productName: names.get(it.productId),
          costPrice: it.unitCost, status: "in_stock", purchaseId: purchaseRef.id, orderId: null, soldAt: null,
          createdAt: FieldValue.serverTimestamp(),
        });
      }
    }
    tx.set(purchaseRef, {
      tenantId: db.id, reference, supplierId: data.supplierId, supplierName: supplier.data().name,
      items: data.items.map((i) => ({ productId: i.productId, name: names.get(i.productId), qty: i.qty, unitCost: i.unitCost, imeiCount: i.imeis.length })),
      total, createdAt: FieldValue.serverTimestamp(),
    });
    return { reference };
  });
}

// ---------------- Devices (IMEI / serial) & warranties ----------------
export async function listDevices() {
  return (await tenantList("devices", 300)).map((x) => ({
    id: x.id, imei: x.imei, serial: x.serial ?? "", productId: x.productId, productName: x.productName,
    costPrice: x.costPrice ?? 0, status: x.status, orderId: x.orderId ?? null,
  }));
}

export async function addDevice(data) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  requireBackend();
  const prod = await col("products").doc(data.productId).get();
  if (!prod.exists || prod.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Product not found.");
  const ref = col("devices").doc(data.imei);
  try {
    await ref.create({
      tenantId: db.id, imei: data.imei, serial: data.serial ?? "", productId: data.productId,
      productName: prod.data().name, costPrice: data.costPrice, status: "in_stock", purchaseId: null,
      orderId: null, soldAt: null, createdAt: FieldValue.serverTimestamp(),
    });
  } catch (e) {
    if (e?.code === 6 || /already exists/i.test(e?.message ?? "")) throw new AdminDataError("DUPLICATE_IMEI", `IMEI ${data.imei} is already registered.`);
    throw e;
  }
}

export async function assignDeviceToOrder(orderId, imei) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  requireBackend();
  const d = db;
  const orderRef = col("orders").doc(orderId);
  const deviceRef = col("devices").doc(imei);
  await d.runTransaction(async (tx) => {
    const [orderSnap, devSnap] = await tx.getAll(orderRef, deviceRef);
    if (!orderSnap.exists || orderSnap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Order not found.");
    if (!devSnap.exists || devSnap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "IMEI is not registered.");
    const order = orderSnap.data();
    const dev = devSnap.data();
    if (!["confirmed", "shipped", "delivered"].includes(order.status)) {
      throw new AdminDataError("INVALID_STATE", "Confirm the order before assigning devices.");
    }
    if (dev.status !== "in_stock") throw new AdminDataError("INVALID_STATE", `This device is ${dev.status}, not in stock.`);
    const ordered = order.items.filter((i) => i.productId === dev.productId).reduce((s, i) => s + i.qty, 0);
    if (ordered === 0) throw new AdminDataError("WRONG_PRODUCT", `This IMEI belongs to ${dev.productName}, which is not in the order.`);
    const assigned = (order.deviceAssignments ?? []).filter((a) => a.productId === dev.productId).length;
    if (assigned >= ordered) throw new AdminDataError("ALREADY_FULL", `All ${ordered} unit(s) of ${dev.productName} already have an IMEI.`);

    const now = new Date();
    tx.update(deviceRef, { status: "sold", orderId: orderSnap.id, soldAt: Timestamp.fromDate(now), updatedAt: FieldValue.serverTimestamp() });
    tx.update(orderRef, { deviceAssignments: FieldValue.arrayUnion({ imei, productId: dev.productId }), updatedAt: FieldValue.serverTimestamp() });
    tx.set(col("warranties").doc(imei), {
      tenantId: db.id, userId: order.userId ?? null, imei, productId: dev.productId, productName: dev.productName, orderId: orderSnap.id,
      orderReference: order.reference, customerName: order.customer?.name ?? "", customerPhone: order.customer?.phone ?? "",
      startAt: Timestamp.fromDate(now), endsAt: Timestamp.fromDate(addMonths(now, DEFAULT_WARRANTY_MONTHS)),
      voided: false, createdAt: FieldValue.serverTimestamp(),
    });
    queueNotification(db, tx, order.userId, {
      type: "warranty",
      title: `Warranty started for ${dev.productName}`,
      body: "Your 12-month warranty is now active. See it in your warranty portal.",
      link: "/account/warranty",
    });
  });
}

export async function listWarranties() {
  const now = new Date();
  return (await tenantList("warranties", 300)).map((w) => ({
    id: w.id, imei: w.imei, productName: w.productName, orderReference: w.orderReference, customerName: w.customerName,
    customerPhone: w.customerPhone, startAt: iso(w.startAt), endsAt: iso(w.endsAt),
    status: warrantyStatus(iso(w.endsAt), now, w.voided),
  }));
}

// ---------------- Repairs ----------------
export async function listRepairs() {
  return (await tenantList("repairs", 100)).map((r) => ({
    id: r.id, reference: r.reference, customerName: r.customerName, phone: r.phone, deviceModel: r.deviceModel,
    imei: r.imei ?? "", issue: r.issue, estimate: r.estimate, charge: r.charge ?? 0, statusKey: r.status,
    warrantyClaim: !!r.warrantyClaim, createdAt: iso(r.createdAt),
    history: (r.history ?? []).map((h) => ({ status: h.status, note: h.note ?? "", at: iso(h.at) })),
  }));
}

export async function createRepair(data) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  requireBackend();
  const ref = col("repairs").doc();
  let warrantyClaim = false;
  if (data.imei) {
    const w = await col("warranties").doc(data.imei).get();
    // Warranty server se check hoti hai; client ka koi flag nahi manta.
    warrantyClaim = w.exists && w.data().tenantId === db.id && warrantyStatus(iso(w.data().endsAt), new Date(), w.data().voided) === "active";
  }
  await ref.set({
    tenantId: db.id, reference: `RP-${ymd()}-${referenceSuffix(ref.id)}`, customerName: data.customerName, phone: data.phone,
    deviceModel: data.deviceModel, imei: data.imei ?? "", issue: data.issue, estimate: data.estimate,
    warrantyClaim, charge: 0, status: "received", history: [{ status: "received", at: Timestamp.now(), note: "" }],
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function updateRepairStatus({ repairId, status, note, charge }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  requireBackend();
  const ref = col("repairs").doc(repairId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Repair not found.");
    const r = snap.data();
    if (!canRepairTransition(r.status, status)) throw new AdminDataError("INVALID_TRANSITION", `A repair cannot move from ${r.status} to ${status}.`);
    const patch = {
      status,
      history: FieldValue.arrayUnion({ status, at: Timestamp.now(), note: note ?? "" }),
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (status === "delivered") patch.charge = r.warrantyClaim ? 0 : (charge ?? r.estimate);
    tx.update(ref, patch);
    queueNotification(db, tx, r.userId, {
      type: "repair",
      title: `Repair ${r.reference}: ${REPAIR_LABELS[status]}`,
      body: note ?? "",
      link: "/account/repairs",
    });
  });
}

// ---------------- Inventory, stock history, low stock ----------------
export async function getInventorySnapshot() {
  const db = await tdb();
  const col = (n) => db.collection(n);
  if (!isAdminConfigured) return [];
  const [products, inventory] = await Promise.all([
    col("products").where("tenantId", "==", db.id).get(),
    col("inventory").where("tenantId", "==", db.id).get(),
  ]);
  const inv = new Map(inventory.docs.map((d) => [d.id, d.data()]));
  return products.docs
    .map((p) => ({
      id: p.id, name: p.data().name, stock: inv.get(p.id)?.stock ?? 0, avgCost: inv.get(p.id)?.avgCost ?? 0,
    }))
    .sort((a, b) => a.stock - b.stock);
}

export async function getLowStockCount() {
  const db = await tdb();
  const col = (n) => db.collection(n);
  if (!isAdminConfigured) return 0;
  const inventory = await col("inventory").where("tenantId", "==", db.id).get();
  return inventory.docs.filter((d) => (d.data().stock ?? 0) <= LOW_STOCK).length;
}

export async function listMovements() {
  return (await tenantList("stockMovements", 100)).map((m) => ({
    id: m.id, productName: m.productName, type: m.type, delta: m.delta, balanceAfter: m.balanceAfter,
    ref: m.ref ?? "", reason: m.reason ?? "", createdAt: iso(m.createdAt),
  }));
}

export async function adjustStock({ productId, newStock, reason }) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  requireBackend();
  const invRef = col("inventory").doc(productId);
  const prodRef = col("products").doc(productId);
  await db.runTransaction(async (tx) => {
    const [prod, inv] = await tx.getAll(prodRef, invRef);
    if (!prod.exists || prod.data().tenantId !== db.id) throw new AdminDataError("NOT_FOUND", "Product not found.");
    const before = inv.exists ? (inv.data().stock ?? 0) : 0;
    if (before === newStock) throw new AdminDataError("NO_CHANGE", "Stock is already that value.");
    tx.set(invRef, { productId, tenantId: db.id, stock: newStock, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(col("stockMovements").doc(), movementDoc({
      tenantId: db.id, productId, productName: prod.data().name, type: "adjustment", delta: newStock - before,
      balanceAfter: newStock, reason, createdAt: FieldValue.serverTimestamp(),
    }));
  });
}

// ---------------- Reports ----------------
export async function getFinancialReport(days) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  if (!isAdminConfigured) return { configured: false, days, ...computeFinancials({ orders: [] }) };
  const since = days ? Timestamp.fromDate(new Date(Date.now() - days * 86_400_000)) : null;
  const ranged = (name) => {
    let q = col(name).where("tenantId", "==", db.id);
    if (since) q = q.where("createdAt", ">=", since);
    return q.orderBy("createdAt", "desc").limit(1000).get();
  };
  const [ordersSnap, purchasesSnap, repairsSnap, invSnap] = await Promise.all([
    ranged("orders"), ranged("purchases"), ranged("repairs"),
    col("inventory").where("tenantId", "==", db.id).get(),
  ]);

  const orders = ordersSnap.docs.map((o) => {
    const x = o.data();
    return { id: o.id, statusKey: x.status, createdAt: iso(x.createdAt), totals: x.totals, items: x.items };
  });
  const deliveredIds = orders.filter((o) => o.statusKey === "delivered").map((o) => o.id).slice(0, 500);
  const costDocs = deliveredIds.length ? await db.getAll(...deliveredIds.map((id) => col("orderCosts").doc(id))) : [];
  const costs = new Map(costDocs.filter((c) => c.exists).map((c) => [c.id, c.data().cogs ?? 0]));

  const avgCost = new Map(invSnap.docs.map((d) => [d.id, d.data().avgCost ?? 0]));
  const stock = new Map(invSnap.docs.map((d) => [d.id, d.data().stock ?? 0]));
  return {
    configured: true,
    days,
    ...computeFinancials({
      orders, costs, avgCost, stock,
      purchases: purchasesSnap.docs.map((p) => ({ total: p.data().total })),
      repairs: repairsSnap.docs.map((r) => ({ statusKey: r.data().status, charge: r.data().charge })),
    }),
  };
}

// ---------------- Invoice ----------------
export async function getOrderForInvoice(orderId) {
  const db = await tdb();
  const col = (n) => db.collection(n);
  if (!isAdminConfigured) return null;
  const snap = await col("orders").doc(orderId).get();
  if (!snap.exists || snap.data().tenantId !== db.id) return null;
  const x = snap.data();
  return {
    ...orderToView(snap.id, x),
    statusKey: x.status,
    invoiceNumber: `INV-${x.reference}`,
    deviceAssignments: x.deviceAssignments ?? [],
  };
}
