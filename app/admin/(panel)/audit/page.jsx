import { Badge } from "@/components/ui/badge";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { formatDate } from "@/lib/utils/format";
import { listAuditLogs } from "@/services/server/staff-data";

export const metadata = { title: "Audit log" };

export default async function Page() {
  await requireAdminPage("audit.view");
  const logs = await listAuditLogs(150);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Audit log</h1>
      <p className="text-sm text-muted-foreground">Every admin sign-in and change, newest first. Entries cannot be edited or deleted from the app.</p>
      {logs.length === 0 ? (
        <p className="text-sm text-muted-foreground">No entries yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-background">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Audit log entries</caption>
            <thead className="border-b text-xs text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="p-3">When</th>
                <th scope="col" className="p-3">Who</th>
                <th scope="col" className="p-3">Action</th>
                <th scope="col" className="p-3">Target</th>
                <th scope="col" className="p-3">Result</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b last:border-0">
                  <td className="p-3 whitespace-nowrap">{l.createdAt ? `${formatDate(l.createdAt)} ${new Date(l.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : "-"}</td>
                  <td className="p-3">{l.actorEmail || "unknown"} <span className="text-xs text-muted-foreground">{l.role}</span></td>
                  <td className="p-3 font-mono text-xs">{l.action}</td>
                  <td className="p-3 font-mono text-xs break-all">{l.target}</td>
                  <td className="p-3"><Badge variant={l.ok ? "mint" : "destructive"}>{l.ok ? "OK" : l.note || "Failed"}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
