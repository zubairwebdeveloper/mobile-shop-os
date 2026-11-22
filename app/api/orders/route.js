import { NextResponse } from "next/server";
import { ApiError, verifyBearer } from "@/lib/auth/verify-request";
import { rateLimit } from "@/lib/api/rate-limit";
import { OrderError } from "@/lib/orders/build-order";
import { isTenantError, tenantErrorStatus } from "@/lib/tenant/errors";
import { orderRequestSchema } from "@/lib/validations/orders";
import { createOrder } from "@/services/server/orders";

const MAX_BODY_BYTES = 32 * 1024;

const fail = (status, code, message, extra = {}) =>
  NextResponse.json({ error: { code, message } }, { status, ...extra });

export async function POST(request) {
  try {
    const decoded = await verifyBearer(request);

    const limit = rateLimit(`orders:${decoded.uid}`, { limit: 5, windowMs: 60_000 });
    if (!limit.ok) {
      return fail(429, "RATE_LIMITED", "Too many order attempts. Please wait a minute.", {
        headers: { "Retry-After": String(limit.retryAfter) },
      });
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request is too large.");
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new ApiError(400, "INVALID_JSON", "Invalid request.");
    }

    const parsed = orderRequestSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new ApiError(400, "VALIDATION_FAILED", `${issue.path.join(".") || "request"}: ${issue.message}`);
    }

    const { order, duplicate } = await createOrder(decoded.uid, parsed.data);
    return NextResponse.json({ order, duplicate }, { status: duplicate ? 200 : 201 });
  } catch (err) {
    if (err instanceof ApiError || err instanceof OrderError) {
      return fail(err.status, err.code, err.message);
    }
    if (isTenantError(err)) return fail(tenantErrorStatus(err), err.code, err.message);
    console.error("[api/orders] unexpected error:", err);
    return fail(500, "INTERNAL", "We could not place your order. Please try again.");
  }
}
