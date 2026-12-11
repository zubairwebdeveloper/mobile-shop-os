import { Info, Layers, Lock } from "lucide-react";
import { CategoriesClient } from "@/components/admin/categories-client";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminCategories } from "@/services/server/categories";

export const metadata = { title: "Categories" };

export default async function Page() {
  await requireAdminPage("content.manage");
  const items = await listAdminCategories();
  const count = Array.isArray(items) ? items.length : 0;
  const visible = Array.isArray(items)
    ? items.filter((c) => c.active !== false).length
    : 0;

  return (
    <div className="space-y-6">
      {/* header: CSS-only 3D hover (Brands page jaisa) */}
      <div className="[perspective:1000px]">
        <header className="group relative overflow-hidden rounded-2xl border bg-card/80 p-5 shadow-sm backdrop-blur transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(2deg)_rotateY(-2deg)_translateY(-2px)] sm:p-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl"
          />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:rotate-6 motion-safe:group-hover:scale-110">
                <Layers className="size-5" />
              </span>
              <div>
                <h1 className="text-2xl font-extrabold sm:text-3xl">
                  Categories
                </h1>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                  Create the categories your shop sells. They appear on the home
                  page, menu and filters, and in the product form.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border px-3 py-1 text-xs font-medium">
                <b className="tabular-nums">{visible}</b> of{" "}
                <b className="tabular-nums">{count}</b> visible
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                  isAdminConfigured
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                }`}
              >
                {!isAdminConfigured && <Lock className="size-3" />}
                {isAdminConfigured ? "Editable" : "Read-only"}
              </span>
            </div>
          </div>
        </header>
      </div>

      {!isAdminConfigured && (
        <p
          role="note"
          className="flex items-start gap-2 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-4 text-sm text-muted-foreground"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          Firebase Admin is not configured, so this list is read-only.
        </p>
      )}

      <CategoriesClient items={items} editable={isAdminConfigured} />
    </div>
  );
}
