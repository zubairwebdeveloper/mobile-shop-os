import Link from "next/link";
import { ArrowRight, BarChart3, Banknote, Package, Percent, Truck } from "lucide-react";
import { AdminPageHeader, ReadOnlyNote } from "@/components/admin/page-header";
import { BarsChart, GrowBar } from "@/components/admin/chart-motion";
import { Reveal } from "@/components/animations/reveal";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/utils/format";
import { getFinancialReport } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Reports" };

const PERIODS = [
  { key: "7", label: "7 days", days: 7 },
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
  { key: "all", label: "All time", days: null },
];

function Row({ label, value, strong, hint }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3 rounded-md px-1 py-2.5 transition-colors hover:bg-muted/50", strong && "font-bold")}>
      <dt className="text-sm text-muted-foreground">
        {label}
        {hint && <span className="block text-xs">{hint}</span>}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, hint }) {
  return (
    <Tilt3D className="rounded-xl" max={5}>
      <Card className="h-full gap-1 py-4">
        <CardHeader className="pb-0">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            {label}
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>
          </div>
          <CardTitle className="text-xl sm:text-2xl">{value}</CardTitle>
        </CardHeader>
        {hint && <CardContent className="text-xs text-muted-foreground">{hint}</CardContent>}
      </Card>
    </Tilt3D>
  );
}

export default async function ReportsPage({ searchParams }) {
  await requireAdminPage("reports.view");
  const { period } = await searchParams;
  const active = PERIODS.find((p) => p.key === period) ?? PERIODS[1];
  const r = await getFinancialReport(active.days);
  const days = r.daily.slice(-30);
  const max = Math.max(1, ...days.map(([, v]) => v));
  const margin = Math.max(0, Math.min(100, Number(r.marginPct) || 0));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={BarChart3}
        title="Reports"
        description="Profit, cost and cash position, counted from delivered orders."
        badge={active.label}
        editable={r.configured}
      />

      <nav aria-label="Report period" className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Link
            key={p.key}
            href={`/admin/reports?period=${p.key}`}
            aria-current={p.key === active.key ? "page" : undefined}
            className={cn(
              "group/p inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5",
              p.key === active.key ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {p.label}
            {p.key !== active.key && <ArrowRight aria-hidden="true" className="size-3.5 -ml-1 w-0 opacity-0 transition-all duration-200 group-hover/p:ml-0 group-hover/p:w-3.5 group-hover/p:opacity-100" />}
          </Link>
        ))}
      </nav>

      {!r.configured && <ReadOnlyNote>Firebase Admin is not configured, so there is no data to report.</ReadOnlyNote>}

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Banknote} label="Total revenue" value={formatPrice(r.revenue)} hint={`${r.deliveredOrders} delivered orders`} />
        <Kpi icon={Percent} label="Gross profit" value={formatPrice(r.grossProfit)} hint={`Margin ${r.marginPct}%`} />
        <Kpi icon={Package} label="Inventory value" value={formatPrice(r.inventoryValue)} hint="At average cost" />
        <Kpi icon={Truck} label="COD on the way" value={formatPrice(r.outstandingCod)} hint="Shipped, not yet collected" />
      </section>

      <Reveal y={16}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Profit &amp; loss ({active.label})</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                <Row label="Sales revenue" hint={`${r.deliveredOrders} delivered orders`} value={formatPrice(r.salesRevenue)} />
                <Row label="Repair revenue" value={formatPrice(r.repairRevenue)} />
                <Row label="Total revenue" value={formatPrice(r.revenue)} strong />
                <Row label="Cost of goods sold" value={`- ${formatPrice(r.cogs)}`} />
                <Row label="Gross profit" hint={`Margin ${r.marginPct}%`} value={formatPrice(r.grossProfit)} strong />
              </dl>
              <div className="mt-3">
                <p className="text-xs text-muted-foreground">Margin</p>
                <GrowBar pct={margin} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Financial summary</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                <Row label="Purchases (stock bought)" value={formatPrice(r.purchaseSpend)} />
                <Row label="Inventory value" hint="Current stock at average cost" value={formatPrice(r.inventoryValue)} />
                <Row label="COD on the way" hint="Shipped, cash not yet collected" value={formatPrice(r.outstandingCod)} />
                <Row label="Open orders" value={r.openOrders} />
              </dl>
            </CardContent>
          </Card>
        </div>
      </Reveal>

      <Reveal y={16}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily delivered revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {days.length === 0 ? (
              <p className="text-sm text-muted-foreground">No delivered orders in this period.</p>
            ) : (
              <BarsChart daily={days.map(([date, revenue]) => ({ date, revenue }))} maxRevenue={max} />
            )}
          </CardContent>
        </Card>
      </Reveal>

      <p className="text-xs text-muted-foreground">
        Revenue is counted when an order is delivered. Profit uses the average cost recorded at the time of sale; orders placed
        before cost tracking use the current average cost. Taxes and operating expenses are not included.
      </p>
    </div>
  );
}
