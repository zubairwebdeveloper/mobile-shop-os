import { AlertTriangle, DollarSign, Package, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_LABELS } from "@/lib/orders/status";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { LOW_STOCK, getAdminOverview } from "@/services/server/admin-data";
import { ActionsCard, SalesChart, TopProducts } from "@/components/admin/dashboard-charts";
import { SetupChecklist } from "@/components/admin/setup-checklist";
import { buildChecklist } from "@/lib/onboarding/checklist";
import { currentContext } from "@/lib/tenant/context";
import { currentSite } from "@/lib/tenant/current-site";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Dashboard" };

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4">
        <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase">{label}</p>
          <p className="font-heading text-2xl font-extrabold">{value}</p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default async function AdminDashboard() {
  await requireAdminPage("dashboard.view");
  const [o, ctx, site] = await Promise.all([getAdminOverview(), currentContext(), currentSite()]);
  const checklist = buildChecklist({ tenant: ctx.kind === "tenant" ? ctx.tenant : null, site, productCount: o.productCount, activeCount: o.activeCount, orderCount: o.orderCount });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Dashboard</h1>

      {!o.configured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured. Showing demo products read-only; orders and edits need the <code>FIREBASE_ADMIN_*</code>{" "}
          variables.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={ShoppingBag} label="Orders" value={o.orderCount} hint={`${o.byStatus.pending ?? 0} pending`} />
        <Stat icon={DollarSign} label="Revenue" value={formatPrice(o.revenue)} hint="Excludes cancelled orders" />
        <Stat icon={Package} label="Products" value={o.productCount} hint={`${o.activeCount} active`} />
        <Stat icon={AlertTriangle} label="Low stock" value={o.lowStock.length} hint={`${LOW_STOCK} or fewer units`} />
      </div>

      {o.configured && <SetupChecklist checklist={checklist} shopUrl={site.url} />}

      {o.configured && (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <SalesChart d={o.dashboard} />
            <ActionsCard d={o.dashboard} />
          </div>
          <TopProducts d={o.dashboard} />
        </>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent orders</CardTitle>
          </CardHeader>
          <CardContent>
            {o.recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="divide-y text-sm">
                {o.recentOrders.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="font-semibold">{r.reference}</span>
                      <span className="block text-xs text-muted-foreground">
                        {r.customer?.name} &middot; {formatDate(r.createdAt)}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold">{formatPrice(r.totals?.total)}</span>
                      <Badge variant="secondary">{STATUS_LABELS[r.statusKey] ?? r.statusKey}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/orders" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
              All orders
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Low stock</CardTitle>
          </CardHeader>
          <CardContent>
            {o.lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">Everything is well stocked.</p>
            ) : (
              <ul className="divide-y text-sm">
                {o.lowStock.map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-2.5">
                    <span className="font-semibold">{p.name}</span>
                    <Badge variant={p.stock === 0 ? "outline" : "secondary"}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</Badge>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/products" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
              Manage products
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
