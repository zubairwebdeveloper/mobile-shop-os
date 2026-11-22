import { z } from "zod";
import { isValidImei } from "@/lib/shop/imei";
import { REPAIR_STATUSES } from "@/lib/shop/repair-status";

const money = (label) => z.number().int(`${label} must be a whole number`).min(0, `${label} cannot be negative`).max(100_000_000, `${label} is too large`);
const text = (min, max, label) => z.string().trim().min(min, `${label} is required`).max(max, `${label} is too long`);
const phone = z.string().trim().regex(/^(\+92|0)?3\d{2}[\s-]?\d{7}$/, "Enter a valid Pakistani mobile number");
const imei = z.string().trim().refine(isValidImei, "Invalid IMEI (15 digits, valid check digit)");

export const supplierSchema = z.object({
  name: text(2, 80, "Name"),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email").or(z.literal("")).optional(),
  address: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const purchaseItemSchema = z.object({
  productId: text(1, 80, "Product"),
  qty: z.number().int().min(1, "Quantity must be at least 1").max(1000),
  unitCost: money("Unit cost").refine((v) => v > 0, "Unit cost is required"),
  imeis: z.array(imei).max(200).default([]),
});

export const purchaseSchema = z
  .object({
    supplierId: text(1, 80, "Supplier"),
    reference: z.string().trim().max(40).optional(),
    items: z.array(purchaseItemSchema).min(1, "Add at least one item").max(20),
  })
  .superRefine((d, ctx) => {
    const seen = new Set();
    d.items.forEach((it, idx) => {
      if (it.imeis.length > it.qty) {
        ctx.addIssue({ code: "custom", path: ["items", idx, "imeis"], message: "More IMEIs than quantity" });
      }
      for (const m of it.imeis) {
        if (seen.has(m)) ctx.addIssue({ code: "custom", path: ["items", idx, "imeis"], message: `Duplicate IMEI ${m}` });
        seen.add(m);
      }
    });
  });

export const deviceSchema = z.object({
  productId: text(1, 80, "Product"),
  imei,
  serial: z.string().trim().max(40).optional(),
  costPrice: money("Cost"),
});

export const assignDeviceSchema = z.object({ orderId: text(1, 200, "Order"), imei });

export const repairCreateSchema = z.object({
  customerName: text(2, 80, "Customer name"),
  phone,
  deviceModel: text(2, 80, "Device model"),
  imei: z.string().trim().refine((v) => v === "" || isValidImei(v), "Invalid IMEI").optional(),
  issue: text(5, 400, "Issue"),
  estimate: money("Estimate"),
});

export const repairStatusSchema = z.object({
  repairId: text(1, 80, "Repair"),
  status: z.enum(REPAIR_STATUSES),
  note: z.string().trim().max(200).optional(),
  charge: money("Final charge").optional(),
});

export const stockAdjustSchema = z.object({
  productId: text(1, 80, "Product"),
  newStock: z.number().int().min(0).max(100_000),
  reason: text(3, 120, "Reason"),
});
