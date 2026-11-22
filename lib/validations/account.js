import { z } from "zod";
import { isValidImei } from "@/lib/shop/imei";

const text = (min, max, label) => z.string().trim().min(min, `${label} must be at least ${min} characters`).max(max, `${label} is too long (max ${max})`);
const id = z.string().trim().min(1).max(200);
const phone = z.string().trim().regex(/^(\+92|0)?3\d{2}[\s-]?\d{7}$/, "Enter a valid Pakistani mobile number");
const optionalImei = z.string().trim().refine((v) => v === "" || isValidImei(v), "Invalid IMEI (15 digits)").optional();

export const reviewSaveSchema = z.object({
  productId: id,
  rating: z.number().int().min(1, "Choose a rating").max(5),
  title: text(3, 80, "Title"),
  text: text(10, 600, "Review"),
});
export const reviewDeleteSchema = z.object({ productId: id });

export const TICKET_CATEGORIES = ["order", "product", "warranty", "repair", "payment", "other"];
export const ticketCreateSchema = z.object({
  subject: text(5, 100, "Subject"),
  category: z.enum(TICKET_CATEGORIES),
  orderReference: z.string().trim().max(30).optional(),
  message: text(10, 1000, "Message"),
});
export const ticketReplySchema = z.object({ ticketId: id, message: text(2, 1000, "Message") });
export const ticketCloseSchema = z.object({ ticketId: id });

export const repairBookSchema = z.object({
  customerName: text(2, 80, "Name"),
  phone,
  deviceModel: text(2, 80, "Device model"),
  imei: optionalImei,
  issue: text(10, 400, "Issue"),
});
export const repairCancelSchema = z.object({ repairId: id });

export const TRADE_CONDITIONS = ["like_new", "good", "fair", "poor"];
export const tradeInSchema = z.object({
  brand: text(2, 40, "Brand"),
  model: text(2, 80, "Model"),
  storage: z.number().int().min(1).max(4096).optional(),
  condition: z.enum(TRADE_CONDITIONS),
  imei: optionalImei,
  hasBox: z.boolean().default(false),
  notes: z.string().trim().max(300).optional(),
  expectedPrice: z.number().int().min(0).max(2_000_000).optional(),
  phone,
});
export const tradeInRespondSchema = z.object({ tradeInId: id, decision: z.enum(["accept", "decline"]) });

// Admin side
export const staffReplySchema = z.object({ ticketId: id, message: text(2, 1000, "Reply") });
export const tradeInOfferSchema = z.object({ tradeInId: id, offer: z.number().int().min(1, "Enter an offer").max(2_000_000), note: z.string().trim().max(200).optional() });
export const tradeInAdminSchema = z.object({ tradeInId: id, status: z.enum(["rejected", "completed", "cancelled"]), note: z.string().trim().max(200).optional() });
export const reviewModerateSchema = z.object({ reviewId: id, status: z.enum(["approved", "hidden"]) });
