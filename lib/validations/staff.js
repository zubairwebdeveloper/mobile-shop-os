import { z } from "zod";
import { PERMISSIONS, ROLES } from "@/lib/auth/rbac";

const email = z.string().trim().toLowerCase().email("Enter a valid email").max(120);
const uid = z.string().trim().min(1).max(128);
// SUPER_ADMIN UI se nahi banta (sirf script se), isliye yahan sirf baaqi roles.
const staffRole = z.enum(ROLES.filter((r) => r !== "SUPER_ADMIN"));
const permissions = z.array(z.enum(Object.keys(PERMISSIONS))).max(40).optional();

export const staffCreateSchema = z.object({
  email,
  displayName: z.string().trim().min(2, "Enter a name").max(80),
  role: staffRole,
  permissions,
});
export const staffUpdateSchema = z.object({ uid, role: staffRole, permissions });
export const staffActiveSchema = z.object({ uid, active: z.boolean() });
export const staffResetLinkSchema = z.object({ uid });

// Admin login: client Firebase sign-in ke baad ID token server ko jata hai.
export const sessionExchangeSchema = z.object({ idToken: z.string().min(20).max(4096) });
