import { rateLimit } from "@/lib/api/rate-limit";
import { ACCOUNT_ACTIONS } from "@/lib/account/actions";
import { ApiError, verifyBearer } from "@/lib/auth/verify-request";
import { AdminDataError } from "@/lib/admin/errors";
import { isTenantError, tenantErrorStatus } from "@/lib/tenant/errors";

const MAX_BODY = 16 * 1024;
const fail = (status, code, message, headers) => Response.json({ error: { code, message } }, { status, headers });

// Ek dispatcher: customer ke saare account actions (reviews, tickets, repairs, trade-in).
// Har request: Bearer token verify -> action whitelist -> rate limit -> size -> JSON -> zod -> service.
export async function POST(request, { params }) {
  try {
    const { action } = await params;
    const spec = Object.hasOwn(ACCOUNT_ACTIONS, action) ? ACCOUNT_ACTIONS[action] : null;
    if (!spec) return fail(404, "NOT_FOUND", "Unknown action.");

    const user = await verifyBearer(request);

    const limit = rateLimit(`acct:${action}:${user.uid}`, { limit: spec.limit, windowMs: 60_000 });
    if (!limit.ok) return fail(429, "RATE_LIMITED", "Too many requests. Please wait a moment.", { "Retry-After": String(limit.retryAfter) });

    if (!(request.headers.get("content-type") ?? "").includes("application/json")) return fail(415, "UNSUPPORTED_MEDIA_TYPE", "Send JSON.");
    const raw = await request.text();
    if (raw.length > MAX_BODY) return fail(413, "PAYLOAD_TOO_LARGE", "Request is too large.");
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail(400, "INVALID_JSON", "Invalid request.");
    }

    const parsed = spec.schema.safeParse(body);
    if (!parsed.success) return fail(400, "VALIDATION_FAILED", parsed.error.issues[0]?.message ?? "Invalid request.");

    const data = await spec.run(user.uid, user, parsed.data);
    return Response.json({ ok: true, data: data ?? null });
  } catch (e) {
    if (e instanceof ApiError || e instanceof AdminDataError) {
      return fail(e instanceof ApiError ? e.status : 409, e.code, e.message);
    }
    if (isTenantError(e)) return fail(tenantErrorStatus(e), e.code, e.message);
    console.error("[api/account] unexpected error:", e);
    return fail(500, "INTERNAL", "Something went wrong. Please try again.");
  }
}
