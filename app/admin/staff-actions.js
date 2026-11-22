"use server";

import { runAdminAction } from "@/lib/admin/run-action";
import { staffActiveSchema, staffCreateSchema, staffResetLinkSchema, staffUpdateSchema } from "@/lib/validations/staff";
import { createStaff, newResetLink, setStaffActive, updateStaffAccess } from "@/services/server/staff-data";

// Sab kuch "staff.manage" (sirf SUPER_ADMIN) ke peeche, aur har call audit hota hai.
const guard = (action, schema, input, fn) => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  return runAdminAction("staff.manage", action, (session) => fn(parsed.data, session), parsed.data);
};

export const createStaffAction = async (input) => guard("staff.create", staffCreateSchema, input, (d) => createStaff(d));
export const updateStaffAction = async (input) => guard("staff.update", staffUpdateSchema, input, (d, s) => updateStaffAccess(d, s));
export const setStaffActiveAction = async (input) => guard("staff.active", staffActiveSchema, input, (d, s) => setStaffActive(d, s));
export const staffResetLinkAction = async (input) => guard("staff.resetLink", staffResetLinkSchema, input, (d, s) => newResetLink(d, s));
