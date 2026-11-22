import { z } from "zod";
import { MAX_LINE_QTY, PROVINCES } from "@/lib/constants/commerce";

// Server-side order request. Client sirf "kya kharidna hai" batata hai; prices, totals, stock
// aur coupon server khud nikalta hai.
export const orderItemSchema = z.object({
  productId: z.string().min(1).max(80),
  colorName: z.string().min(1).max(60),
  ram: z.number().int().positive().nullable().optional(),
  storage: z.number().int().positive().nullable().optional(),
  qty: z.number().int().min(1).max(MAX_LINE_QTY),
});

export const orderRequestSchema = z.object({
  clientRequestId: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/, "Invalid request id"),
  items: z.array(orderItemSchema).min(1, "Cart is empty").max(50),
  couponCode: z.string().trim().max(20).nullable().optional(),
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(120),
    phone: z.string().regex(/^(\+92|0)?3\d{2}[\s-]?\d{7}$/, "Invalid mobile number"),
  }),
  address: z.object({
    line: z.string().trim().min(8).max(200),
    city: z.string().trim().min(2).max(60),
    province: z.enum(PROVINCES),
    postalCode: z
      .string()
      .regex(/^\d{4,6}$/)
      .or(z.literal(""))
      .optional(),
  }),
  notes: z.string().max(300).optional(),
  paymentMethod: z.enum(["cod", "bank", "easypaisa", "jazzcash"]).default("cod"),
  paymentRef: z.string().trim().max(60).optional(),
});
