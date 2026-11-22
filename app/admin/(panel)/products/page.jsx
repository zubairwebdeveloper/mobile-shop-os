import { ProductsTable } from "@/components/admin/products-table";
import { listAdminCategories } from "@/services/server/categories";
import { listAdminProducts } from "@/services/server/admin-data";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Products" };

export default async function AdminProductsPage() {
  await requireAdminPage("products.view");
  const [products, categories] = await Promise.all([listAdminProducts(), listAdminCategories()]);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Products</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Demo data (read-only). Configure Firebase Admin and run <code>npm run seed</code> to edit real products.
        </p>
      )}
      <ProductsTable products={products} categories={categories.filter((c) => c.active)} editable={isAdminConfigured} />
    </div>
  );
}
