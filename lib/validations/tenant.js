import { z } from "zod";
import { PLAN_IDS } from "@/lib/saas/plans";
import { isValidSlug } from "@/lib/tenant/resolve";

const email = z.string().trim().toLowerCase().email("Enter a valid email").max(120);

export const signupSchema = z.object({
  shopName: z.string().trim().min(2, "Enter your shop name").max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine(isValidSlug, "Use 3-30 lowercase letters, numbers or single hyphens (not a reserved word)"),
  ownerName: z.string().trim().min(2, "Enter your name").max(80),
  ownerEmail: email,
  password: z.string().min(12, "Use at least 12 characters").max(128),
});

export const platformLoginSchema = z.object({ idToken: z.string().min(20).max(4096) });
export const tenantStatusSchema = z.object({ tenantId: z.string().trim().min(1).max(40), status: z.enum(["trial", "active", "suspended"]) });
export const tenantPlanSchema = z.object({
  tenantId: z.string().trim().min(1).max(40),
  plan: z.enum(PLAN_IDS),
  paidUntil: z.string().trim().max(10).regex(/^(\d{4}-\d{2}-\d{2})?$/, "Use YYYY-MM-DD").optional(),
});
export const tenantDomainSchema = z.object({ tenantId: z.string().trim().min(1).max(40), domain: z.string().trim().toLowerCase().min(4).max(253) });

const tid = z.string().trim().min(1).max(40);
export const tenantProfileSchema = z.object({
  tenantId: tid,
  name: z.string().trim().min(2, "Enter the shop name").max(60),
  ownerEmail: email.or(z.literal("")),
  phone: z.string().trim().max(40).default(""),
  contactEmail: email.or(z.literal("")),
  whatsapp: z.string().trim().max(20).regex(/^[0-9+\s-]*$/, "Digits only").default(""),
  address: z.string().trim().max(160).default(""),
});
export const tenantTrialSchema = z.object({ tenantId: tid, days: z.number().int().min(1).max(90) });
export const tenantPaymentSchema = z.object({
  tenantId: tid,
  plan: z.enum(PLAN_IDS),
  months: z.number({ invalid_type_error: "Enter months" }).int().min(1, "At least 1 month").max(24),
  amount: z.number({ invalid_type_error: "Enter the amount" }).int().min(0).max(100_000_000),
  method: z.enum(["cash", "bank", "easypaisa", "jazzcash", "other"]),
  note: z.string().trim().max(200).default(""),
});
export const tenantDomainRemoveSchema = z.object({ tenantId: tid, domain: z.string().trim().toLowerCase().min(4).max(253) });
export const tenantIdSchema = z.object({ tenantId: tid });
export const tenantDeleteSchema = z.object({ tenantId: tid, confirm: z.string().trim().max(40) });

// Shop owner apni branding (storefront par dikhti hai). Logo sirf https URL (upload ya link).
export const brandingSchema = z.object({
  name: z.string().trim().min(2, "Enter the shop name").max(60),
  shortName: z.string().trim().max(40).default(""),
  tagline: z.string().trim().max(120).default(""),
  description: z.string().trim().max(300).default(""),
  phone: z.string().trim().max(40).default(""),
  email: email.or(z.literal("")),
  address: z.string().trim().max(160).default(""),
  whatsapp: z.string().trim().max(20).regex(/^[0-9+\s-]*$/, "Digits only").default(""),
  logo: z.string().trim().max(500).regex(/^(https:\/\/\S+)?$/, "Logo must be an https:// link").default(""),
});

const payMethod = z.object({
  enabled: z.boolean(),
  title: z.string().trim().max(60).default(""),
  account: z.string().trim().max(60).regex(/^[A-Za-z0-9 +\-_/]*$/, "Account/number: letters, digits, spaces, + - only").default(""),
  name: z.string().trim().max(60).default(""),
  instructions: z.string().trim().max(200).default(""),
});
export const paymentsSchema = z
  .object({ cod: payMethod, bank: payMethod, easypaisa: payMethod, jazzcash: payMethod })
  .superRefine((d, ctx) => {
    for (const id of ["bank", "easypaisa", "jazzcash"]) {
      if (d[id].enabled && !d[id].account) ctx.addIssue({ code: "custom", path: [id, "account"], message: `Enter the ${id === "bank" ? "account number / IBAN" : "mobile number"} for ${id}` });
    }
    if (!Object.values(d).some((m) => m.enabled)) ctx.addIssue({ code: "custom", path: ["cod", "enabled"], message: "Keep at least one payment method on" });
  });

export const appearanceSchema = z
  .object({
    theme: z.enum(["noir", "blue", "emerald", "violet", "rose", "orange", "slate"]),
    announcement: z.object({
      enabled: z.boolean(),
      text: z.string().trim().max(160, "Announcement is too long").default(""),
      ctaLabel: z.string().trim().max(30).default(""),
      ctaHref: z.string().trim().max(300).regex(/^(\/[A-Za-z0-9/_\-?=&#.]*|https:\/\/\S+)?$/, "Link must start with / or https://").default(""),
    }),
  })
  .superRefine((d, ctx) => {
    if (d.announcement.enabled && !d.announcement.text) ctx.addIssue({ code: "custom", path: ["announcement", "text"], message: "Write the announcement text or turn it off" });
  });

export const installmentsSchema = z.object({
  enabled: z.boolean(),
  minPrice: z.coerce.number().int("Whole rupees only").min(0).max(10_000_000),
  plans: z
    .array(
      z.object({
        months: z.coerce.number().int("Months must be a whole number").min(2, "Minimum 2 months").max(24, "Maximum 24 months"),
        markupPct: z.coerce.number().min(0, "Markup cannot be negative").max(60, "Markup is too high"),
      }),
    )
    .min(1, "Add at least one plan")
    .max(4),
});
