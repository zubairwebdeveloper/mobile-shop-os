import "server-only";
import { rateLimit } from "@/lib/api/rate-limit";
import { isAiConfigured } from "@/lib/ai/config";
import { GeminiError } from "@/lib/ai/gemini";
import { getAdminSession } from "@/lib/auth/admin-session";
import { can } from "@/lib/auth/rbac";
import { currentPlan, currentTenantId } from "@/lib/tenant/context";
import { isTenantError, tenantErrorStatus } from "@/lib/tenant/errors";
import { planAllows } from "@/lib/saas/plans";

const MAX_BODY = 16 * 1024;

const json = (status, body, headers) => Response.json(body, { status, headers });
const fail = (status, code, message, headers) => json(status, { error: { code, message } }, headers);

const clientIp = (request) => request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

// Har AI route isi se banta hai, taake validation/limits kahin miss na ho:
//   enabled check -> (admin session) -> rate limit -> body size -> JSON -> zod -> handler.
//   auth: "public" (login nahi chahiye) ya "admin" (staff session cookie + ai.use permission)
export function aiRoute({ name, schema, auth = "public", permission = "ai.use", limit = 8, handler }) {
  return async function POST(request) {
    try {
      if (!isAiConfigured()) return fail(503, "AI_NOT_CONFIGURED", "AI features are not available right now.");

      // Tenant + plan: AI sirf un shops ke liye jin ke plan mein hai (suspended/unknown host par error).
      const plan = await currentPlan();
      if (!planAllows(plan, "ai")) return fail(403, "PLAN_FEATURE", "AI features are not included in this shop's plan.");

      let subject = clientIp(request);
      if (auth === "admin") {
        const session = await getAdminSession();
        if (!session) return fail(401, "UNAUTHORIZED", "Admin sign-in required.");
        if (!can(session, permission)) return fail(403, "FORBIDDEN", "You do not have permission to use this tool.");
        subject = `admin:${session.uid}`;
      }

      // Global cap (kharcha control) + per-user/IP cap.
      const tid = await currentTenantId();
      const global = rateLimit("ai:global", { limit: 120, windowMs: 60_000 });
      const perTenant = rateLimit(`ai:t:${tid}`, { limit: 60, windowMs: 60_000 });
      const mine = rateLimit(`ai:${name}:${tid}:${subject}`, { limit, windowMs: 60_000 });
      if (!global.ok || !perTenant.ok || !mine.ok) {
        const retry = String(Math.max(global.retryAfter, perTenant.retryAfter, mine.retryAfter) || 30);
        return fail(429, "RATE_LIMITED", "Too many AI requests. Please wait a moment.", { "Retry-After": retry });
      }

      if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
        return fail(415, "UNSUPPORTED_MEDIA_TYPE", "Send JSON.");
      }
      const raw = await request.text();
      if (raw.length > MAX_BODY) return fail(413, "PAYLOAD_TOO_LARGE", "Request is too large.");
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return fail(400, "INVALID_JSON", "Invalid request.");
      }

      const parsed = schema.safeParse(body);
      if (!parsed.success) return fail(400, "VALIDATION_FAILED", parsed.error.issues[0]?.message ?? "Invalid request.");

      const result = await handler({ input: parsed.data, request });
      if (result instanceof Response) return result;
      return json(200, result);
    } catch (e) {
      if (e instanceof GeminiError) {
        const status = e.code === "AI_TIMEOUT" ? 504 : e.code === "AI_BLOCKED" ? 422 : 502;
        return fail(status, e.code, "The AI assistant could not answer right now. Please try again.");
      }
      if (isTenantError(e)) return fail(tenantErrorStatus(e), e.code, e.message);
      if (e?.name === "AiRouteError") return fail(e.status, e.code, e.message);
      console.error(`[ai/${name}] unexpected error:`, e);
      return fail(500, "INTERNAL", "Something went wrong. Please try again.");
    }
  };
}

export class AiRouteError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "AiRouteError";
    this.status = status;
    this.code = code;
  }
}
