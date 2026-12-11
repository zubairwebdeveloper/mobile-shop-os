import { Info, Lock, Tags } from "lucide-react";
import { BrandsClient } from "@/components/admin/brands-client";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminBrands } from "@/services/server/brands";

export const metadata = { title: "Brands" };

export default async function Page() {
  await requireAdminPage("content.manage");
  const items = await listAdminBrands();
  const count = Array.isArray(items) ? items.length : 0;

  return (
    <div className="space-y-6">
      {/* header: CSS-only 3D hover (no client JS needed in this server component) */}
      <div className="[perspective:1000px]">
        <header className="group relative overflow-hidden rounded-2xl border bg-card/80 p-5 shadow-sm backdrop-blur transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(2deg)_rotateY(-2deg)_translateY(-2px)] sm:p-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
          />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:rotate-6 motion-safe:group-hover:scale-110">
                <Tags className="size-5" />
              </span>
              <div>
                <h1 className="text-2xl font-extrabold sm:text-3xl">Brands</h1>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                  Brands appear automatically from your products. Here you can
                  fix the display name, add a tagline and logo, change the order
                  or hide a brand from the store menu and brand strip.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full border px-3 py-1 text-xs font-medium">
                <b className="tabular-nums">{count}</b> brand
                {count === 1 ? "" : "s"}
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
          Firebase Admin is not configured, so this list is empty and read-only.
        </p>
      )}

      <BrandsClient items={items} editable={isAdminConfigured} />
    </div>
  );
}
