import { WarrantiesClient } from "@/components/admin/warranties-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listWarranties } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Warranties" };

export default async function Page() {
  await requireAdminPage("warranties.view");
  const warranties = await listWarranties();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Warranties</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <WarrantiesClient warranties={warranties} />
    </div>
  );
}
