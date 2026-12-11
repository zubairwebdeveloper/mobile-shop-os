import { AlertTriangle, Info, Wrench } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { RepairsClient } from "@/components/admin/repairs-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listRepairs } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Repairs" };

export default async function Page() {
  await requireAdminPage("repairs.manage");

  // Firestore fail ho to poora page crash hone ke bajaye saaf message dikhao.
  let repairs = [];
  let loadFailed = false;
  try {
    const result = await listRepairs();
    repairs = Array.isArray(result) ? result : [];
  } catch (err) {
    console.error("Could not load repairs", err);
    loadFailed = true;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Wrench}
        title="Repairs"
        description="Log repair requests, check warranty by IMEI and track each device from received to delivered."
        count={repairs.length}
        noun="repair"
        editable={isAdminConfigured}
      />

      {!isAdminConfigured && (
        <p
          role="note"
          className="flex items-start gap-2 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-4 text-sm text-muted-foreground"
        >
          <Info
            className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          Firebase Admin is not configured, so this section is empty and
          read-only.
        </p>
      )}

      {loadFailed && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          Could not load repairs. Refresh the page to try again.
        </p>
      )}

      <RepairsClient repairs={repairs} editable={isAdminConfigured} />
    </div>
  );
}
