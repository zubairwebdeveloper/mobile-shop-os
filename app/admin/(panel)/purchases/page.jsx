import { PurchasesClient } from "@/components/admin/purchases-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminProducts } from "@/services/server/admin-data";
import { listPurchases, listSuppliers } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Purchases" };

export default async function Page() {
  await requireAdminPage("purchases.manage");
  const [purchases, suppliers, products] = await Promise.all([listPurchases(), listSuppliers(), listAdminProducts()]);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Purchases</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <PurchasesClient purchases={purchases} suppliers={suppliers} products={products.map((p) => ({ id: p.id, name: p.name }))} editable={isAdminConfigured} />
    </div>
  );
}
