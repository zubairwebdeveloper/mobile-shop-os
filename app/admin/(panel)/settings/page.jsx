import { Suspense } from "react";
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
      site={{ name: site.name, shortName: tenant?.branding?.shortName ?? "", tagline: site.tagline, description: site.description, phone: site.contact.phone, email: site.contact.email, address: site.contact.address, whatsapp: site.whatsapp, logo: site.logo }}
      payments={site.payments}
      installments={site.installments}
      appearance={{ theme: site.theme, announcement: site.announcement }}
      plan={{ name: plan?.name ?? "-", trial: !!plan?.trial, daysLeft: plan?.daysLeft ?? null, expired: !!plan?.expired, limits: plan?.limits ?? { staff: 0, ordersPerMonth: 0 }, features: plan?.features ?? {} }}
      usage={usage}
    />
  );
}

export default function Page() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Settings</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <Body />
      </Suspense>
    </div>
  );
}
