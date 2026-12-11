import { Suspense } from "react";
import { Lock, Settings } from "lucide-react";
import { SettingsClient } from "@/components/admin/settings-client";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { currentContext } from "@/lib/tenant/context";
import { buildSite } from "@/lib/tenant/site";
import { tenantUsage } from "@/services/server/tenants";

export const metadata = { title: "Settings" };

async function Body() {
  const session = await requireAdminPage("settings.manage");
  const ctx = await currentContext();
  const tenant = ctx.kind === "tenant" ? ctx.tenant : null;
  const site = buildSite(tenant);
  const usage = await tenantUsage(session.tenantId);
  const plan = ctx.plan;
  return (
    <SettingsClient
      editable={isAdminConfigured}
      site={{
        name: site.name,
        shortName: tenant?.branding?.shortName ?? "",
        tagline: site.tagline,
        description: site.description,
        phone: site.contact.phone,
        email: site.contact.email,
        address: site.contact.address,
        whatsapp: site.whatsapp,
        logo: site.logo,
      }}
      payments={site.payments}
      installments={site.installments}
      appearance={{ theme: site.theme, announcement: site.announcement }}
      plan={{
        name: plan?.name ?? "-",
        trial: !!plan?.trial,
        daysLeft: plan?.daysLeft ?? null,
        expired: !!plan?.expired,
        limits: plan?.limits ?? { staff: 0, ordersPerMonth: 0 },
        features: plan?.features ?? {},
      }}
      usage={usage}
    />
  );
}

function SettingsSkeleton() {
  const pulse = "animate-pulse rounded-xl bg-muted motion-reduce:animate-none";
  return (
    <div role="status" aria-busy="true" className="space-y-4">
      <span className="sr-only">Loading…</span>
      <div className={`${pulse} h-24`} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className={`${pulse} h-48`} />
        <div className={`${pulse} h-48`} />
      </div>
      <div className={`${pulse} h-40`} />
    </div>
  );
}

export default function Page() {
  return (
    <div className="space-y-6">
      {/* header: CSS-only 3D hover (no client JS needed in this server component) */}
      <div className="[perspective:1000px]">
        <header className="group relative overflow-hidden rounded-2xl border bg-card/80 p-5 shadow-sm backdrop-blur transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(2deg)_rotateY(-2deg)_translateY(-2px)] sm:p-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 motion-safe:group-hover:rotate-90 motion-safe:group-hover:scale-110">
                <Settings className="size-5" />
              </span>
              <div>
                <h1 className="text-2xl font-extrabold sm:text-3xl">
                  Settings
                </h1>
                <p className="text-sm text-muted-foreground">
                  Store details, payments, appearance and plan.
                </p>
              </div>
            </div>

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
        </header>
      </div>

      <Suspense fallback={<SettingsSkeleton />}>
        <Body />
      </Suspense>
    </div>
  );
}
