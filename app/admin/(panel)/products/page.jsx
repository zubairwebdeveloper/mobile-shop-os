import { AlertTriangle, Info, Package } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ProductsTable } from "@/components/admin/products-table";
import { listAdminCategories } from "@/services/server/categories";
import { listAdminProducts } from "@/services/server/admin-data";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Products" };

export default async function AdminProductsPage() {
  await requireAdminPage("products.view");

  // Firestore fail ho to poora page crash hone ke bajaye saaf message dikhao.
  let products = [];
  let categories = [];
  let loadFailed = false;
  try {
    const [p, c] = await Promise.all([
      listAdminProducts(),
      listAdminCategories(),
    ]);
    products = Array.isArray(p) ? p : [];
    categories = Array.isArray(c) ? c.filter((cat) => cat.active) : [];
  } catch (err) {
    console.error("Could not load products", err);
    loadFailed = true;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Package}
        title="Products"
        description="Add devices and accessories, set prices, colours and storage options, and control what customers see in the store."
        count={products.length}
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
          <span>
            Demo data (read-only). Configure Firebase Admin and run{" "}
            <code>npm run seed</code> to edit real products.
          </span>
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
          Could not load products. Refresh the page to try again.
        </p>
      )}

      <ProductsTable
        products={products}
        categories={categories}
        editable={isAdminConfigured}
      />
    </div>
  );
}
