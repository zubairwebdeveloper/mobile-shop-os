import { ShieldCheck, TriangleAlert } from "lucide-react";
import { WarrantiesClient } from "@/components/admin/warranties-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listWarranties } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Warranties" };

export default async function Page() {
  await requireAdminPage("warranties.view");
  const warranties = await listWarranties();
  const count = Array.isArray(warranties) ? warranties.length : 0;

  return (
    <div className="space-y-6">
      <header className="flex items-start gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl border bg-card shadow-sm">
          <ShieldCheck className="size-6" aria-hidden />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Warranties
          </h1>
          <p className="text-sm text-muted-foreground">
            {count} {count === 1 ? "warranty" : "warranties"} registered
          </p>
        </div>
      </header>

      {!isAdminConfigured && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-dashed bg-muted/40 p-4 text-sm text-muted-foreground"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Firebase Admin is not configured, so this section is empty and
            read-only.
          </p>
        </div>
      )}

      <WarrantiesClient warranties={warranties} />
    </div>
  );
}
