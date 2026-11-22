import { SuppliersClient } from "@/components/admin/suppliers-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listSuppliers } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Suppliers" };

export default async function Page() {
  await requireAdminPage("suppliers.manage");
  const suppliers = await listSuppliers();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Suppliers</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <SuppliersClient suppliers={suppliers} editable={isAdminConfigured} />
    </div>
  );
}
