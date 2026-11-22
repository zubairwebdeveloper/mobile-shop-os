import Link from "next/link";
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
    <div className={cn("flex items-baseline justify-between gap-3 py-2.5", strong && "font-bold")}>
      <dt className="text-sm text-muted-foreground">
        {label}
        {hint && <span className="block text-xs">{hint}</span>}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

export default async function ReportsPage({ searchParams }) {
  await requireAdminPage("reports.view");
  const { period } = await searchParams;
  const active = PERIODS.find((p) => p.key === period) ?? PERIODS[1];
  const r = await getFinancialReport(active.days);
  const max = Math.max(1, ...r.daily.map(([, v]) => v));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">Reports</h1>
        <nav aria-label="Report period" className="flex gap-2">
          {PERIODS.map((p) => (
            <Link
              key={p.key}
              href={`/admin/reports?period=${p.key}`}
              aria-current={p.key === active.key ? "page" : undefined}
              className={cn("rounded-full border px-3 py-1 text-sm font-semibold", p.key === active.key ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </div>

      {!r.configured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so there is no data to report.
        </p>
      )}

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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily delivered revenue</CardTitle>
        </CardHeader>
        <CardContent>
          {r.daily.length === 0 ? (
            <p className="text-sm text-muted-foreground">No delivered orders in this period.</p>
          ) : (
            <ul className="space-y-1.5" aria-label="Daily revenue">
              {r.daily.slice(-30).map(([day, value]) => (
                <li key={day} className="flex items-center gap-3 text-xs">
                  <span className="w-20 shrink-0 text-muted-foreground">{day}</span>
                  <span className="h-3 rounded bg-primary" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} aria-hidden="true" />
                  <span className="font-semibold">{formatPrice(value)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Revenue is counted when an order is delivered. Profit uses the average cost recorded at the time of sale; orders placed
        before cost tracking use the current average cost. Taxes and operating expenses are not included.
      </p>
    </div>
  );
}
