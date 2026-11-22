import { RepairsClient } from "@/components/admin/repairs-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listRepairs } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Repairs" };

export default async function Page() {
  await requireAdminPage("repairs.manage");
  const repairs = await listRepairs();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Repairs</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <RepairsClient repairs={repairs} editable={isAdminConfigured} />
    </div>
  );
}
