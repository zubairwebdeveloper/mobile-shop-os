import { z } from "zod";
import { CATEGORY_ICONS, CATEGORY_SHAPES, slugify } from "@/lib/catalog/taxonomy";

const money = (label, min = 0, max = 10_000_000) =>
  z.number({ invalid_type_error: `${label} must be a number`, required_error: `${label} is required` })
    .int(`${label} must be a whole number`).min(min, `${label} is too small`).max(max, `${label} is too large`);

export const adminCouponSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,20}$/, "Code: 3-20 letters, numbers, - or _"),
    type: z.enum(["percent", "fixed", "freeship"]),
    value: money("Value"),
    maxDiscount: money("Max discount", 1).nullable().default(null),
    minSubtotal: money("Minimum order"),
    description: z.string().trim().max(120).default(""),
    active: z.boolean().default(true),
  })
  .superRefine((d, ctx) => {
    if (d.type === "percent" && (d.value < 1 || d.value > 90)) ctx.addIssue({ code: "custom", path: ["value"], message: "Percent must be 1-90" });
    if (d.type === "fixed" && d.value < 1) ctx.addIssue({ code: "custom", path: ["value"], message: "Enter the discount amount" });
  });

export const adminFaqSchema = z.object({
  id: z.string().trim().max(60).optional(),
  q: z.string().trim().min(5, "Enter the question").max(200),
  a: z.string().trim().min(5, "Enter the answer").max(1500),
});

export const adminPostSchema = z.object({
  title: z.string().trim().min(4, "Enter a title").max(120),
  category: z.string().trim().min(2, "Enter a category").max(40),
  excerpt: z.string().trim().max(240).default(""),
  body: z.string().trim().min(20, "Write the article text").max(20_000),
  readTime: money("Read time", 1, 120),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  slug: z.string().trim().toLowerCase().max(60).optional(),
});
export const postSlug = (title) => slugify(title);

export const contentIdSchema = z.object({ id: z.string().trim().min(1).max(80) });

export const adminBrandSchema = z.object({
  slug: z.string().trim().toLowerCase().max(60).optional(),
  name: z.string().trim().min(2, "Enter the brand name").max(40, "Name is too long"),
  tagline: z.string().trim().max(120, "Tagline is too long").default(""),
  logo: z.string().trim().max(500).regex(/^(https:\/\/[^\s]+)?$/, "Use an https:// image link or leave empty").default(""),
  order: money("Order", 0, 999).default(0),
  active: z.boolean().default(true),
});

export const adminCategorySchema = z.object({
  slug: z.string().trim().toLowerCase().max(60).optional(),
  name: z.string().trim().min(2, "Enter the category name").max(40, "Name is too long"),
  text: z.string().trim().max(120, "Description is too long").default(""),
  icon: z.enum(CATEGORY_ICONS).default("smartphone"),
  shape: z.enum(CATEGORY_SHAPES).default("phone"),
  order: money("Order", 0, 999).default(0),
  active: z.boolean().default(true),
});
