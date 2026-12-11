"use server";

import { runAdminAction } from "@/lib/admin/run-action";
import { adminBrandSchema, adminCategorySchema, adminCouponSchema, adminFaqSchema, adminPostSchema, contentIdSchema } from "@/lib/validations/content";
import { deleteBrand, saveBrand } from "@/services/server/brands";
import { deleteCategory, saveCategory } from "@/services/server/categories";
import { deleteCoupon, deleteFaq, deletePost, saveCoupon, saveFaq, savePost } from "@/services/server/content-admin";

const bad = (parsed) => ({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." });
const make = (schema, action, fn) => async (input) => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return bad(parsed);
  return runAdminAction("content.manage", action, () => fn(parsed.data), parsed.data.id ? { id: parsed.data.id } : { name: parsed.data.code ?? parsed.data.title ?? parsed.data.q ?? parsed.data.name });
};

export const saveCouponAction = make(adminCouponSchema, "coupon.save", saveCoupon);
export const deleteCouponAction = make(contentIdSchema, "coupon.delete", (d) => deleteCoupon(d.id));
export const saveFaqAction = make(adminFaqSchema, "faq.save", saveFaq);
export const deleteFaqAction = make(contentIdSchema, "faq.delete", (d) => deleteFaq(d.id));
export const savePostAction = make(adminPostSchema, "post.save", savePost);
export const deletePostAction = make(contentIdSchema, "post.delete", (d) => deletePost(d.id));
export const saveCategoryAction = make(adminCategorySchema, "category.save", saveCategory);
export const deleteCategoryAction = make(contentIdSchema, "category.delete", (d) => deleteCategory(d.id));
export const saveBrandAction = make(adminBrandSchema, "brand.save", saveBrand);
export const deleteBrandAction = make(contentIdSchema, "brand.delete", (d) => deleteBrand(d.id));
