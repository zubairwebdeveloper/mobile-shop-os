import { z } from "zod";

export const adminLoginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const int = (min, max, label) =>
  z.number().int(`${label} must be a whole number`).min(min, `${label} must be at least ${min}`).max(max, `${label} is too large`);

export { PRODUCT_CATEGORIES, PRODUCT_CONDITIONS } from "@/lib/catalog/taxonomy";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #1a1a2e");
const httpsUrl = z.string().trim().max(500).regex(/^https:\/\/[^\s]+$/, "Use an https:// image link");

// Ek hi schema create aur edit dono ke liye: poora product (specs, variants, colours, images, highlights...).
export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Enter the product name").max(100),
    brand: z.string().trim().min(2, "Enter the brand").max(40),
    category: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Choose a category").max(60),
    condition: z.enum(["New", "Used", "Refurbished"]),
    basePrice: int(1, 10_000_000, "Price"),
    compareAtPrice: int(1, 10_000_000, "Compare-at price").nullable(),
    stock: int(0, 100_000, "Stock"),
    badge: z.string().trim().max(24, "Badge is too long").default(""),
    summary: z.string().trim().max(200, "Summary is too long").default(""),
    description: z.string().trim().max(3000, "Description is too long").default(""),
    warranty: z.string().trim().max(80, "Warranty text is too long").default(""),
    images: z.array(z.object({ url: httpsUrl })).max(6, "Up to 6 images").default([]),
    colors: z
      .array(z.object({ name: z.string().trim().min(1, "Colour name").max(30), hex }))
      .min(1, "Add at least one colour")
      .max(8, "Up to 8 colours"),
    ramOptions: z.array(z.object({ value: int(1, 128, "RAM"), delta: int(0, 10_000_000, "Extra price") })).max(6).default([]),
    storageOptions: z.array(z.object({ value: int(1, 8192, "Storage"), delta: int(0, 10_000_000, "Extra price") })).max(6).default([]),
    specs: z
      .array(z.object({ key: z.string().trim().min(1, "Spec name").max(40), value: z.string().trim().min(1, "Spec value").max(120) }))
      .max(30, "Up to 30 specifications")
      .default([]),
    highlights: z.array(z.object({ text: z.string().trim().min(1, "Highlight").max(100) })).max(8, "Up to 8 highlights").default([]),
    status: z.enum(["active", "draft"]),
    featured: z.boolean(),
    bestseller: z.boolean(),
  })
  .refine((d) => d.compareAtPrice === null || d.compareAtPrice >= d.basePrice, {
    path: ["compareAtPrice"],
    message: "Compare-at price must be at least the price",
  });
export const productCreateSchema = productSchema;
export const productEditSchema = productSchema;

export const productIdSchema = z.object({ productId: z.string().trim().min(1).max(120) });

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
export const orderPaymentSchema = z.object({ orderId: z.string().min(1).max(200), paid: z.boolean() });

export const orderStatusSchema = z.object({
  orderId: z.string().min(1).max(200),
  status: z.enum(ORDER_STATUSES),
});
