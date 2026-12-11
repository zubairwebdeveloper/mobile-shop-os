"use client";

import Link from "next/link";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  Bell,
  Heart,
  LifeBuoy,
  Package,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { CountUp } from "@/components/animations/count-up";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { useHydrated } from "@/hooks/use-hydrated";
import { useOwnData } from "@/hooks/use-own-data";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/utils/format";
import { listMyOrders } from "@/services/firebase/orders";
import {
  listMyNotifications,
  listMyRepairs,
  listMyTickets,
  listMyWarranties,
} from "@/services/firebase/account";

async function loadAll(uid) {
  const [orders, tickets, repairs, warranties, notes] = await Promise.all([
    listMyOrders(uid, 5),
    listMyTickets(uid),
    listMyRepairs(uid),
    listMyWarranties(uid),
    listMyNotifications(uid),
  ]);
  return { orders, tickets, repairs, warranties, notes };
}

// `attention`: jis card par kuch karna baqi ho (khule tickets, unread...) woh halka highlight hota hai.
function Stat({ icon: Icon, label, value, href, attention = false }) {
  return (
    <Tilt3D className="rounded-xl" max={5}>
      <Link
        href={href}
        className={cn(
          "group/stat relative block h-full rounded-xl border p-4 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          attention && "border-primary/40 bg-primary/5",
        )}
      >
        {attention && (
          <span
            aria-hidden="true"
            className="absolute right-3 top-3 size-2 rounded-full bg-primary"
          />
        )}
        <Icon
          className="mb-2 size-5 text-primary transition-transform duration-300 group-hover/stat:-rotate-6 group-hover/stat:scale-110 motion-reduce:transition-none"
          aria-hidden="true"
        />
        <p className="text-2xl font-bold">
          <CountUp value={Number(value) || 0} />
        </p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </Link>
    </Tilt3D>
  );
}

const statusText = (s) => String(s ?? "").replace(/_/g, " ");

export function DashboardClient() {
  const { user } = useAuth();
  const ready = useHydrated();
  const wish = useSelector((s) =>
    ready && s.wishlist.hydrated ? s.wishlist.ids.length : 0,
  );
  const { status, data } = useOwnData(() => loadAll(user.uid), [user.uid]);
  if (status === "loading") return <LoadingList />;
  if (status === "error") return <LoadError />;

  const orders = data.orders ?? [];
  const openTickets = (data.tickets ?? []).filter(
    (t) => t.status !== "closed",
  ).length;
  const openRepairs = (data.repairs ?? []).filter(
    (r) => !["delivered", "cancelled"].includes(r.statusKey),
  ).length;
  const active = (data.warranties ?? []).filter(
    (w) => w.status === "active",
  ).length;
  const unread = (data.notes ?? []).filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-extrabold sm:text-2xl">
        Welcome back
        {user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat
          icon={Package}
          label="Recent orders"
          value={orders.length}
          href="/account/orders"
        />
        <Stat
          icon={Heart}
          label="Wishlist"
          value={wish}
          href="/account/wishlist"
        />
        <Stat
          icon={ShieldCheck}
          label="Active warranties"
          value={active}
          href="/account/warranty"
        />
        <Stat
          icon={Wrench}
          label="Open repairs"
          value={openRepairs}
          href="/account/repairs"
          attention={openRepairs > 0}
        />
        <Stat
          icon={LifeBuoy}
          label="Open tickets"
          value={openTickets}
          href="/account/support"
          attention={openTickets > 0}
        />
        <Stat
          icon={Bell}
          label="Unread"
          value={unread}
          href="/account/notifications"
          attention={unread > 0}
        />
      </div>
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">Latest orders</CardTitle>
          {orders.length > 0 && (
            <Link
              href="/account/orders"
              className="group/all inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              View all{" "}
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 transition-transform group-hover/all:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          )}
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <div className="py-4 text-center">
              <p className="text-sm text-muted-foreground">
                No orders yet. Your orders will show up here.
              </p>
              <Link
                href="/shop"
                className={buttonVariants({ size: "sm", className: "mt-3" })}
              >
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="divide-y">
              {orders.map((o) => (
                <li
                  key={o.id}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <Link
                    href={`/account/orders/${o.id}`}
                    className="font-semibold hover:underline"
                  >
                    {o.reference}
                  </Link>
                  <span className="text-muted-foreground capitalize">
                    {statusText(o.status)}
                  </span>
                  <span>{formatPrice(o.totals?.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
