import { SupportAdminClient } from "@/components/admin/support-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listTickets } from "@/services/server/support-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Support tickets" };

export default async function Page() {
  await requireAdminPage("support.manage");
  const data = await listTickets();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Support tickets</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <SupportAdminClient tickets={data} editable={isAdminConfigured} />
    </div>
  );
}
