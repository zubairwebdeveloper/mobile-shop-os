"use client";

import Link from "next/link";
import { useSelector } from "react-redux";
import { Bell, Heart, LifeBuoy, Package, ShieldCheck, Wrench } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useHydrated } from "@/hooks/use-hydrated";
import { useOwnData } from "@/hooks/use-own-data";
import { formatPrice } from "@/lib/utils/format";
import { listMyOrders } from "@/services/firebase/orders";
import { listMyNotifications, listMyRepairs, listMyTickets, listMyWarranties } from "@/services/firebase/account";

async function loadAll(uid) {
  const [orders, tickets, repairs, warranties, notes] = await Promise.all([
    listMyOrders(uid, 5), listMyTickets(uid), listMyRepairs(uid), listMyWarranties(uid), listMyNotifications(uid),
  ]);
  return { orders, tickets, repairs, warranties, notes };
}

function Stat({ icon: Icon, label, value, href }) {
  return (
    <Link href={href} className="block rounded-xl border p-4 transition-colors hover:bg-muted">
      <Icon className="mb-2 size-5 text-primary" aria-hidden="true" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </Link>
  );
}

export function DashboardClient() {
  const { user } = useAuth();
  const ready = useHydrated();
  const wish = useSelector((s) => (ready && s.wishlist.hydrated ? s.wishlist.ids.length : 0));
  const { status, data } = useOwnData(() => loadAll(user.uid), [user.uid]);
  if (status === "loading") return <LoadingList />;
  if (status === "error") return <LoadError />;

  const openTickets = data.tickets.filter((t) => t.status !== "closed").length;
  const openRepairs = data.repairs.filter((r) => !["delivered", "cancelled"].includes(r.statusKey)).length;
  const active = data.warranties.filter((w) => w.status === "active").length;
  const unread = data.notes.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <p className="text-lg font-semibold">Welcome back{user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat icon={Package} label="Recent orders" value={data.orders.length} href="/account/orders" />
        <Stat icon={Heart} label="Wishlist" value={wish} href="/account/wishlist" />
        <Stat icon={ShieldCheck} label="Active warranties" value={active} href="/account/warranty" />
        <Stat icon={Wrench} label="Open repairs" value={openRepairs} href="/account/repairs" />
        <Stat icon={LifeBuoy} label="Open tickets" value={openTickets} href="/account/support" />
        <Stat icon={Bell} label="Unread" value={unread} href="/account/notifications" />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base">Latest orders</CardTitle></CardHeader>
        <CardContent>
          {data.orders.length === 0 ? <p className="text-sm text-muted-foreground">No orders yet.</p> : (
            <ul className="divide-y">
              {data.orders.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <Link href={`/account/orders/${o.id}`} className="font-semibold hover:underline">{o.reference}</Link>
                  <span className="text-muted-foreground">{o.status}</span>
                  <span>{formatPrice(o.totals.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
