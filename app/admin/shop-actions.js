"use server";

import { runAdminAction } from "@/lib/admin/run-action";
import {
  assignDeviceSchema, deviceSchema, purchaseSchema, repairCreateSchema, repairStatusSchema, stockAdjustSchema, supplierSchema,
} from "@/lib/validations/shop";
import {
  addDevice, adjustStock, assignDeviceToOrder, createPurchase, createRepair, createSupplier, updateRepairStatus,
} from "@/services/server/shop-data";

// Har action: input zod se validate -> session verify -> server-side transaction.
const guard = (permission, action, schema, input, fn) => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  return runAdminAction(permission, action, () => fn(parsed.data), parsed.data);
};

export const createSupplierAction = async (input) => guard("suppliers.manage", "supplier.create", supplierSchema, input, createSupplier);
export const createPurchaseAction = async (input) => guard("purchases.manage", "purchase.create", purchaseSchema, input, createPurchase);
export const addDeviceAction = async (input) => guard("devices.manage", "device.add", deviceSchema, input, addDevice);
export const assignDeviceAction = async (input) => guard("devices.manage", "device.assign", assignDeviceSchema, input, (d) => assignDeviceToOrder(d.orderId, d.imei));
export const createRepairAction = async (input) => guard("repairs.manage", "repair.create", repairCreateSchema, input, createRepair);
export const updateRepairStatusAction = async (input) => guard("repairs.manage", "repair.status", repairStatusSchema, input, updateRepairStatus);
export const adjustStockAction = async (input) => guard("inventory.manage", "stock.adjust", stockAdjustSchema, input, adjustStock);
