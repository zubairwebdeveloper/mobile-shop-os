import { CategoriesClient } from "@/components/admin/categories-client";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminCategories } from "@/services/server/categories";

export const metadata = { title: "Categories" };

export default async function Page() {
  await requireAdminPage("content.manage");
  const items = await listAdminCategories();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Categories</h1>
        <p className="mt-1 text-sm text-muted-foreground">Create the categories your shop sells. They appear on the home page, menu and filters, and in the product form.</p>
      </div>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this list is read-only.
        </p>
      )}
      <CategoriesClient items={items} editable={isAdminConfigured} />
    </div>
  );
}
