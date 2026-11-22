import "server-only";
import { AuthError, getAdminSession, requireAdminAction } from "@/lib/auth/admin-session";
import { auditTarget, writeAudit } from "@/lib/admin/audit";

// Admin server actions ka common wrapper:
//   permission verify (har baar, layout par bharosa nahi) -> kaam -> audit log -> {ok}/{error}.
// `known` errors (AdminDataError) ka message user ko dikhta hai; baaqi sab generic.
export async function runAdminAction(permission, action, fn, input) {
  let session;
  try {
    session = await requireAdminAction(permission);
    const data = await fn(session);
    await writeAudit({ session, action, target: auditTarget(input) });
    return { ok: true, data: data ?? null };
  } catch (e) {
    if (e instanceof AuthError || e?.name === "AuthError") {
      if (e.code === "FORBIDDEN") {
        await writeAudit({ session: await getAdminSession(), action, target: auditTarget(input), ok: false, note: "forbidden" });
        return { ok: false, error: "You do not have permission to do that." };
      }
      return { ok: false, error: "Your admin session has expired. Sign in again." };
    }
    if (session) await writeAudit({ session, action, target: auditTarget(input), ok: false, note: e?.name === "AdminDataError" ? e.code : "error" });
    if (e?.code && typeof e.code === "string" && e.expose !== false && e.name === "AdminDataError") {
      return { ok: false, error: e.message };
    }
    console.error("[admin action]", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
