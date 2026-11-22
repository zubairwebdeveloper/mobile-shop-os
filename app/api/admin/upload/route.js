import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/api/rate-limit";
import { AuthError, requireAdminAction } from "@/lib/auth/admin-session";
import { isTenantError, tenantErrorStatus } from "@/lib/tenant/errors";
import { MAX_IMAGE_BYTES, saveProductImage } from "@/services/server/uploads";

const fail = (status, error) => NextResponse.json({ ok: false, error }, { status });

// Admin product image upload (multipart, field "file"). Session + products.manage ya settings.manage zaroori.
export async function POST(request) {
  try {
    let session;
    try {
      session = await requireAdminAction("products.manage");
    } catch (e) {
      if (e?.code !== "FORBIDDEN") throw e;
      session = await requireAdminAction("settings.manage"); // logo upload
    }
    const limit = rateLimit(`upload:${session.tenantId}:${session.uid}`, { limit: 30, windowMs: 60_000 });
    if (!limit.ok) return fail(429, "Too many uploads. Wait a minute.");
    if (Number(request.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES + 64 * 1024) return fail(413, "Image must be under 2 MB.");
    let file;
    try {
      file = (await request.formData()).get("file");
    } catch {
      return fail(400, "Invalid upload.");
    }
    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") return fail(400, "Choose an image file.");
    if (file.size > MAX_IMAGE_BYTES) return fail(413, "Image must be under 2 MB.");
    const url = await saveProductImage(Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ ok: true, url });
  } catch (e) {
    if (e instanceof AuthError || e?.name === "AuthError") return fail(e.code === "FORBIDDEN" ? 403 : 401, e.code === "FORBIDDEN" ? "You do not have permission." : "Sign in again.");
    if (isTenantError(e)) return fail(tenantErrorStatus(e), "This shop is not available.");
    if (e?.name === "AdminDataError") return fail(400, e.message);
    console.error("[upload]", e);
    return fail(500, "Upload failed. Try again.");
  }
}
