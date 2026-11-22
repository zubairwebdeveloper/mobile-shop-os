import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Clock, CreditCard, Truck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPrice } from "@/lib/utils/format";

const short = (n) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
const label = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

// Server component: SVG bar chart (koi chart library nahi). Har bar ka text alternative neeche table-jaisi list mein.
export function SalesChart({ d }) {
  const H = 140;
  const W = 100 / d.daily.length;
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
        </CardDescription>
      </CardHeader>
      <CardContent>
        <svg viewBox={`0 0 100 ${H / 4}`} preserveAspectRatio="none" role="img" aria-label={`Daily revenue for the last ${d.daily.length} days`} className="h-40 w-full">
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1="0" x2="100" y1={(H / 4) * g} y2={(H / 4) * g} stroke="currentColor" strokeOpacity="0.08" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          ))}
          {d.daily.map((x, i) => {
            const h = (x.revenue / d.maxRevenue) * (H / 4 - 2);
            return (
              <rect key={x.date} x={i * W + W * 0.18} y={H / 4 - h} width={W * 0.64} height={Math.max(h, x.revenue > 0 ? 0.6 : 0.3)} rx="0.8" className={x.revenue > 0 ? "fill-primary" : "fill-muted"}>
                <title>{`${label(x.date)}: ${formatPrice(x.revenue)} (${x.orders} orders)`}</title>
              </rect>
            );
          })}
        </svg>
        <div className="mt-1 flex justify-between text-[11px] text-muted-foreground" aria-hidden="true">
          <span>{label(d.daily[0].date)}</span>
          <span>peak {short(d.maxRevenue)}</span>
          <span>{label(d.daily.at(-1).date)}</span>
        </div>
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
              <Link href={href} className="flex items-center gap-3 py-3 hover:text-primary">
                <span className={"grid size-9 place-items-center rounded-lg " + (n > 0 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}><Icon className="size-4" /></span>
                <span className="flex-1">{l}</span>
                <span className="font-heading text-lg font-extrabold">{n}</span>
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
              <li key={p.name + i}>
                <div className="flex justify-between gap-3">
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-muted-foreground">{p.qty} sold</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(p.qty / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
