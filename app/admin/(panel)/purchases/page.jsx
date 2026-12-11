import { AlertTriangle, Info, PackagePlus } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PurchasesClient } from "@/components/admin/purchases-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminProducts } from "@/services/server/admin-data";
import { listPurchases, listSuppliers } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Purchases" };

export default async function Page() {
  await requireAdminPage("purchases.manage");

  // Firestore fail ho to poora page crash hone ke bajaye saaf message dikhao.
  let purchases = [];
  let suppliers = [];
  let products = [];
  let loadFailed = false;
  try {
    const [pur, sup, prod] = await Promise.all([
      listPurchases(),
      listSuppliers(),
      listAdminProducts(),
    ]);
    purchases = Array.isArray(pur) ? pur : [];
    suppliers = Array.isArray(sup) ? sup : [];
    products = Array.isArray(prod)
      ? prod.map((p) => ({ id: p.id, name: p.name }))
      : [];
  } catch (err) {
    console.error("Could not load purchases", err);
    loadFailed = true;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={PackagePlus}
        title="Purchases"
        description="Record stock you buy from suppliers. Receiving a purchase adds stock, updates your average cost and registers IMEIs."
        count={purchases.length}
        noun="purchase"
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
          Could not load purchases. Refresh the page to try again.
        </p>
      )}

      <PurchasesClient
        purchases={purchases}
        suppliers={suppliers}
        products={products}
        editable={isAdminConfigured}
      />
    </div>
  );
}
