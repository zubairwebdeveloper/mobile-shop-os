import { z } from "zod";

const id = z.string().trim().min(1).max(80);
const msg = z.object({
  role: z.enum(["user", "model"]),
  text: z.string().trim().min(1, "Message is empty").max(500, "Message is too long (max 500 characters)"),
});

// History: aakhri 8 messages, aur akhri message user ka hona chahiye.
const chat = z
  .array(msg)
  .min(1)
  .max(8)
  .refine((m) => m.length === 0 || m[m.length - 1].role === "user", "The last message must be from the user");

export const assistantSchema = z.object({ messages: chat });
export const supportSchema = z.object({ messages: chat });
export const recommendSchema = z.object({ productId: id });
export const compareSchema = z.object({ productIds: z.array(id).min(2, "Pick at least 2 products").max(3, "Compare up to 3 products") });
export const budgetSchema = z.object({
  budget: z.number().int().min(5000, "Budget is too low").max(2_000_000, "Budget is too high"),
  priorities: z.array(z.enum(["camera", "battery", "gaming", "display", "performance", "value", "compact"])).max(4).default([]),
  notes: z.string().trim().max(300).optional(),
});
export const searchSchema = z.object({ query: z.string().trim().min(2, "Type what you are looking for").max(200) });
export const reviewsSchema = z.object({ productId: id });

export const adminAssistantSchema = z.object({ question: z.string().trim().min(3).max(400) });
export const adminInsightsSchema = z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30) });
export const adminDescriptionSchema = z.object({
  productId: id,
  tone: z.enum(["professional", "friendly", "concise"]).default("professional"),
});
export const saveDescriptionSchema = z.object({
  productId: id,
  description: z.string().trim().min(20, "Description is too short").max(1200, "Description is too long"),
});
