"use server";

import { runAdminAction } from "@/lib/admin/run-action";
import { orderPaymentSchema, orderStatusSchema, productCreateSchema, productEditSchema, productIdSchema } from "@/lib/validations/admin";
import { saveDescriptionSchema } from "@/lib/validations/ai";
import { setAdminOrderPaid, createAdminProduct, deleteAdminProduct, updateAdminOrderStatus, updateAdminProduct, updateAdminProductDescription } from "@/services/server/admin-data";

export async function saveProductAction(productId, input) {
  const parsed = productEditSchema.safeParse(input);
  if (typeof productId !== "string" || !parsed.success) {
    return { ok: false, error: parsed.error?.issues[0]?.message ?? "Invalid product." };
  }
  return runAdminAction("products.manage", "product.update", () => updateAdminProduct(productId, parsed.data), { productId });
}

export async function setOrderStatusAction(input) {
  const parsed = orderStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid order update." };
  return runAdminAction("orders.manage", "order.status", () => updateAdminOrderStatus(parsed.data.orderId, parsed.data.status), parsed.data);
}

export async function setOrderPaidAction(input) {
  const parsed = orderPaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid payment update." };
  return runAdminAction("orders.manage", parsed.data.paid ? "order.paid" : "order.unpaid", () => setAdminOrderPaid(parsed.data.orderId, parsed.data.paid), { orderId: parsed.data.orderId });
}

export async function saveProductDescriptionAction(input) {
  const parsed = saveDescriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid description." };
  return runAdminAction("products.manage", "product.description", () => updateAdminProductDescription(parsed.data.productId, parsed.data.description), parsed.data);
}

export async function createProductAction(input) {
  const parsed = productCreateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid product." };
  return runAdminAction("products.manage", "product.create", () => createAdminProduct(parsed.data), { name: parsed.data.name });
}

export async function deleteProductAction(input) {
  const parsed = productIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid product." };
  return runAdminAction("products.manage", "product.delete", () => deleteAdminProduct(parsed.data.productId), parsed.data);
}
