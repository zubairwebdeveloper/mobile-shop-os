import { InventoryClient } from "@/components/admin/inventory-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { getInventorySnapshot, listMovements } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Inventory" };

export default async function Page() {
  await requireAdminPage("inventory.view");
  const [inventory, movements] = await Promise.all([getInventorySnapshot(), listMovements()]);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Inventory</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <InventoryClient inventory={inventory} movements={movements} editable={isAdminConfigured} />
    </div>
  );
}
