import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/api/rate-limit";
import { isTenantError, tenantErrorStatus } from "@/lib/tenant/errors";
import { trackOrder } from "@/services/server/track";

const schema = z.object({
  reference: z.string().trim().toUpperCase().regex(/^[A-Z]{2}-\d{8}-[A-Z0-9]{4}$/, "Enter the order number, e.g. ZM-20261120-AB12"),
  phone: z.string().trim().regex(/^(\+92|0)?3\d{2}[\s-]?\d{7}$/, "Enter the mobile number used on the order"),
});

export async function POST(request) {
  try {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const limit = rateLimit(`track:${ip}`, { limit: 10, windowMs: 10 * 60_000 }); // reference guess karne se bachav
    if (!limit.ok) return NextResponse.json({ ok: false, error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
    const raw = await request.text();
    if (raw.length > 1024) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 413 });
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
    const order = await trackOrder(parsed.data.reference, parsed.data.phone);
    if (order?.unavailable) return NextResponse.json({ ok: false, error: "Order tracking needs the live shop. Try again later." }, { status: 503 });
    if (!order) return NextResponse.json({ ok: false, error: "No order found with these details. Check the number and phone." }, { status: 404 });
    return NextResponse.json({ ok: true, order });
  } catch (e) {
    if (isTenantError(e)) return NextResponse.json({ ok: false, error: "This shop is not available." }, { status: tenantErrorStatus(e) });
    return NextResponse.json({ ok: false, error: "Could not look up the order. Try again." }, { status: 500 });
  }
}
