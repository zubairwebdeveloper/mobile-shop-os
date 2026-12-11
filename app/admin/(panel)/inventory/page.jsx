import { AlertTriangle, Boxes, Info } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { InventoryClient } from "@/components/admin/inventory-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import {
  getInventorySnapshot,
  listMovements,
} from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Inventory" };

export default async function Page() {
  await requireAdminPage("inventory.view");

  // Firestore fail ho to poora page crash hone ke bajaye saaf message dikhao.
  let inventory = [];
  let movements = [];
  let loadFailed = false;
  try {
    const [inv, mov] = await Promise.all([
      getInventorySnapshot(),
      listMovements(),
    ]);
    inventory = Array.isArray(inv) ? inv : [];
    movements = Array.isArray(mov) ? mov : [];
  } catch (err) {
    console.error("Could not load inventory", err);
    loadFailed = true;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Boxes}
        title="Inventory"
        description="Track stock levels, see low-stock alerts and review every stock movement. Sales, purchases and adjustments all show up in the history."
        count={inventory.length}
        noun="product"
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
          Could not load inventory. Refresh the page to try again.
        </p>
      )}

      <InventoryClient
        inventory={inventory}
        movements={movements}
        editable={isAdminConfigured}
      />
    </div>
  );
}
