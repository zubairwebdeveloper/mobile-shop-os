import Link from "next/link";
import { PackageX, ReceiptText, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_LABELS } from "@/lib/orders/status";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { LOW_STOCK, getAdminOverview } from "@/services/server/admin-data";
import {
  ActionsCard,
  SalesChart,
  TopProducts,
} from "@/components/admin/dashboard-charts";
import { SetupChecklist } from "@/components/admin/setup-checklist";
import { buildChecklist } from "@/lib/onboarding/checklist";
import { currentContext } from "@/lib/tenant/context";
import { currentSite } from "@/lib/tenant/current-site";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { can } from "@/lib/auth/rbac";
import {
  ArrowLink,
  QuickActions,
  Reveal,
  StatCard,
} from "@/components/admin/dashboard-motion";

export const metadata = { title: "Dashboard" };

const ACTIONS = [
  {
    key: "n",
    single: true,
    href: "/admin/products",
    label: "Add a product",
    hint: "Open products, then add new",
    icon: "products",
    perm: "products.view",
  },
  {
    href: "/admin/orders",
    label: "Review orders",
    hint: "Confirm, ship and deliver",
    icon: "orders",
    perm: "orders.view",
  },
  {
    href: "/admin/inventory",
    label: "Check stock",
    hint: "Low and out-of-stock items",
    icon: "stock",
    perm: "inventory.view",
  },
  {
    href: "/admin/coupons",
    label: "Create a coupon",
    hint: "Run a discount campaign",
    icon: "coupon",
    perm: "content.manage",
  },
  {
    href: "/admin/reports",
    label: "See profit report",
    hint: "Revenue, cost and margin",
    icon: "report",
    perm: "reports.view",
  },
];

// Status tones. Unknown keys fall back to neutral, so nothing breaks if your keys differ.
const STATUS_TONE = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  confirmed: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  shipped: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  delivered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  cancelled: "bg-red-500/15 text-red-700 dark:text-red-300",
};

function initials(name) {
  const parts = String(name ?? "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("") || "?";
}

function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed py-10 text-center">
      <Icon className="size-8 text-muted-foreground" aria-hidden />
      <p className="text-sm font-semibold">{title}</p>
      <p className="max-w-xs text-xs text-muted-foreground">{text}</p>
    </div>
  );
}

export default async function AdminDashboard() {
  const session = await requireAdminPage("dashboard.view");
  const actions = ACTIONS.filter((a) => can(session, a.perm)).slice(0, 4);
  const [o, ctx, site] = await Promise.all([
    getAdminOverview(),
    currentContext(),
    currentSite(),
  ]);
  const checklist = buildChecklist({
    tenant: ctx.kind === "tenant" ? ctx.tenant : null,
    site,
    productCount: o.productCount,
    activeCount: o.activeCount,
    orderCount: o.orderCount,
  });
  const pending = o.byStatus.pending ?? 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            {pending > 0
              ? `${pending} order${pending === 1 ? "" : "s"} waiting for your review.`
              : "You're all caught up on orders."}
          </p>
        </div>
        {can(session, "orders.view") && pending > 0 && (
          <Link
            href="/admin/orders"
            className="inline-flex min-h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            Review pending
          </Link>
        )}
      </header>

      {!o.configured && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-dashed bg-muted/40 p-4 text-sm text-muted-foreground"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Firebase Admin is not configured. Showing demo products read-only;
            orders and edits need the <code>FIREBASE_ADMIN_*</code> variables.
          </p>
        </div>
      )}

      <section
        aria-label="Key numbers"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          icon="orders"
          label="Orders"
          value={o.orderCount}
          hint={`${pending} pending`}
          href={can(session, "orders.view") ? "/admin/orders" : undefined}
        />
        <StatCard
          icon="revenue"
          label="Revenue"
          value={o.revenue}
          money
          hint="Excludes cancelled orders"
        />
        <StatCard
          icon="products"
          label="Products"
          value={o.productCount}
          hint={`${o.activeCount} active`}
          href={can(session, "products.view") ? "/admin/products" : undefined}
        />
        <StatCard
          icon="lowStock"
          label="Low stock"
          value={o.lowStock.length}
          hint={`${LOW_STOCK} or fewer units`}
          href={can(session, "inventory.view") ? "/admin/inventory" : undefined}
        />
      </section>

      {actions.length > 0 && <QuickActions actions={actions} />}

      {o.configured && (
        <SetupChecklist checklist={checklist} shopUrl={site.url} />
      )}

      {o.configured && (
        <>
          <Reveal>
            <div className="grid gap-6 lg:grid-cols-3">
              <SalesChart d={o.dashboard} />
              <ActionsCard d={o.dashboard} />
            </div>
          </Reveal>
          <Reveal>
            <TopProducts d={o.dashboard} />
          </Reveal>
        </>
      )}

      <Reveal>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recent orders</CardTitle>
            </CardHeader>
            <CardContent>
              {o.recentOrders.length === 0 ? (
                <EmptyState
                  icon={ReceiptText}
                  title="No orders yet"
                  text="New orders will show up here as soon as customers check out."
                />
              ) : (
                <ul className="divide-y text-sm">
                  {o.recentOrders.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 py-3">
                      <span
                        aria-hidden
                        className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold"
                      >
                        {initials(r.customer?.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {r.reference}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {r.customer?.name} &middot; {formatDate(r.createdAt)}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-semibold tabular-nums">
                          {formatPrice(r.totals?.total)}
                        </span>
                        <Badge
                          variant="secondary"
                          className={STATUS_TONE[r.statusKey] ?? ""}
                        >
                          {STATUS_LABELS[r.statusKey] ?? r.statusKey}
                        </Badge>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <ArrowLink href="/admin/orders">All orders</ArrowLink>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Low stock</CardTitle>
            </CardHeader>
            <CardContent>
              {o.lowStock.length === 0 ? (
                <EmptyState
                  icon={PackageX}
                  title="Everything is well stocked"
                  text={`Products with ${LOW_STOCK} or fewer units will appear here.`}
                />
              ) : (
                <ul className="divide-y text-sm">
                  {o.lowStock.map((p) => {
                    const pct = Math.max(
                      4,
                      Math.min(100, (p.stock / Math.max(LOW_STOCK, 1)) * 100),
                    );
                    const out = p.stock === 0;
                    return (
                      <li key={p.id} className="space-y-2 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="min-w-0 truncate font-semibold">
                            {p.name}
                          </span>
                          <Badge
                            variant={out ? "outline" : "secondary"}
                            className="shrink-0"
                          >
                            {out ? "Out of stock" : `${p.stock} left`}
                          </Badge>
                        </div>
                        <div
                          role="presentation"
                          className="h-1.5 overflow-hidden rounded-full bg-muted"
                        >
                          <div
                            className={
                              out
                                ? "h-full rounded-full bg-red-500"
                                : "h-full rounded-full bg-amber-500"
                            }
                            style={{ width: out ? "100%" : `${pct}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <ArrowLink href="/admin/products">Manage products</ArrowLink>
            </CardContent>
          </Card>
        </div>
      </Reveal>
    </div>
  );
}
