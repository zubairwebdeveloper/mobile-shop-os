import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Clock, CreditCard, Truck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarsChart, GrowBar } from "@/components/admin/chart-motion";
import { formatPrice } from "@/lib/utils/format";

const short = (n) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

// Server components: data yahan, animation chart-motion.jsx (client) mein. Sirf plain data client ko jata hai.
export function SalesChart({ d }) {
  const up = d.change >= 0;
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-base">Sales, last {d.daily.length} days</CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-foreground">{formatPrice(d.thisWeek)}</span> this week
          <span className={"inline-flex items-center gap-0.5 font-semibold " + (up ? "text-accent" : "text-destructive")}>
            {up ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />} {Math.abs(d.change)}%
          </span>
          vs previous week
          <span className="ml-auto text-xs">Peak day {short(d.maxRevenue)}</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <BarsChart daily={d.daily.map((x) => ({ date: x.date, revenue: x.revenue, orders: x.orders }))} maxRevenue={d.maxRevenue} />
      </CardContent>
    </Card>
  );
}

export function ActionsCard({ d }) {
  const items = [
    { icon: Clock, label: "Orders to confirm", n: d.pending, href: "/admin/orders" },
    { icon: CreditCard, label: "Payments to verify", n: d.awaitingPayment, href: "/admin/orders" },
    { icon: Truck, label: "Ready to ship", n: d.toShip, href: "/admin/orders" },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Needs your attention</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y text-sm">
          {items.map(({ icon: Icon, label: l, n, href }) => (
            <li key={l}>
              <Link href={href} className="group/a flex items-center gap-3 py-3 transition-colors hover:text-primary">
                <span className={"grid size-9 place-items-center rounded-lg transition-transform duration-300 group-hover/a:scale-110 group-hover/a:-rotate-6 " + (n > 0 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                  <Icon className="size-4" />
                </span>
                <span className="relative flex-1">
                  <span className="relative">
                    {l}
                    <span aria-hidden="true" className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/a:scale-x-100" />
                  </span>
                </span>
                <span className="font-heading text-lg font-extrabold">{n}</span>
                <ArrowRight aria-hidden="true" className="size-4 -translate-x-1 opacity-0 transition-all duration-200 group-hover/a:translate-x-0 group-hover/a:opacity-100" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">Average order {formatPrice(d.avgOrder)}</p>
      </CardContent>
    </Card>
  );
}

export function TopProducts({ d }) {
  const max = Math.max(1, ...d.top.map((p) => p.qty));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Best sellers</CardTitle>
        <CardDescription>By units sold (excludes cancelled)</CardDescription>
      </CardHeader>
      <CardContent>
        {d.top.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sales yet.</p>
        ) : (
          <ol className="space-y-3 text-sm">
            {d.top.map((p, i) => (
              <li key={p.name + i} className="group/t rounded-lg p-1.5 transition-colors hover:bg-muted/60">
                <div className="flex justify-between gap-3">
                  <span className="font-semibold">
                    <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                    {p.name}
                  </span>
                  <span className="text-muted-foreground">{p.qty} sold</span>
                </div>
                <GrowBar pct={(p.qty / max) * 100} />
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
