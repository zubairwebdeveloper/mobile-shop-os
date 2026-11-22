import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/api/rate-limit";
import { validateCoupon } from "@/lib/cart/pricing";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { isTenantError, tenantErrorStatus } from "@/lib/tenant/errors";
import { couponSchema } from "@/lib/validations/forms";
import { MOCK_COUPONS } from "@/data/mock/coupons";
import { tdb } from "@/lib/tenant/db";
import { headers } from "next/headers";

// Cart par coupon check: shop ke apne coupons (tenants/<id>/coupons). Mock coupons sirf tab jab Firebase configured nahi.
// Final faisla order banate waqt server dobara karta hai.
export async function POST(request) {
  try {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const limit = rateLimit(`coupon:${ip}`, { limit: 30, windowMs: 60_000 });
    if (!limit.ok) return NextResponse.json({ ok: false, error: "Too many attempts. Please wait a minute." }, { status: 429 });
    const raw = await request.text();
    if (raw.length > 2048) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 413 });
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    }
    const parsed = couponSchema.safeParse(body);
    const subtotal = Number(body?.subtotal);
    if (!parsed.success || !Number.isFinite(subtotal) || subtotal < 0) {
      return NextResponse.json({ ok: false, error: parsed.error?.issues[0]?.message ?? "Invalid request." }, { status: 400 });
    }
    const code = parsed.data.code.trim().toUpperCase();
    let coupons = MOCK_COUPONS;
    if (isAdminConfigured) {
      const db = await tdb();
      const snap = await db.collection("coupons").doc(code).get();
      const c = snap.exists ? snap.data() : null;
      coupons = c && c.active !== false && c.tenantId === db.id ? [c] : [];
    }
    const result = validateCoupon(code, subtotal, coupons);
    if (!result.ok) return NextResponse.json({ ok: false, error: result.error });
    const { code: cc, type, value, maxDiscount, minSubtotal, description } = result.coupon;
    return NextResponse.json({ ok: true, coupon: { code: cc, type, value, maxDiscount: maxDiscount ?? null, minSubtotal, description: description ?? "" } });
  } catch (e) {
    if (isTenantError(e)) return NextResponse.json({ ok: false, error: "This shop is not available." }, { status: tenantErrorStatus(e) });
    return NextResponse.json({ ok: false, error: "Could not check the coupon. Try again." }, { status: 500 });
  }
}
