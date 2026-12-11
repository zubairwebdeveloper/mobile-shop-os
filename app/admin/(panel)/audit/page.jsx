import { ScrollText } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { formatDate } from "@/lib/utils/format";
import { listAuditLogs } from "@/services/server/staff-data";
import { AuditLogClient } from "@/components/admin/audit-log-client";

export const metadata = { title: "Audit log" };

export default async function Page() {
  await requireAdminPage("audit.view");
  const logs = await listAuditLogs(150);

  // Format on the server so the client markup always matches (no timezone hydration mismatch).
  const rows = logs.map((l) => ({
    id: l.id,
    whenText: l.createdAt
      ? `${formatDate(l.createdAt)} ${new Date(l.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
      : "-",
    at: l.createdAt ? new Date(l.createdAt).getTime() : null,
    actorEmail: l.actorEmail || "unknown",
    role: l.role || "",
    action: l.action || "",
    target: l.target || "",
    ok: Boolean(l.ok),
    note: l.note || "",
  }));

  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const last24h = rows.filter((r) => r.at != null && r.at >= dayAgo).length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={ScrollText}
        title="Audit log"
        description="Every admin sign-in and change, newest first. Entries cannot be edited or deleted from the app."
        badge={
          <>
            <b className="tabular-nums">{last24h}</b> in the last 24h
          </>
        }
      />
      <AuditLogClient logs={rows} last24h={last24h} />
    </div>
  );
}
