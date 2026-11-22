"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { useAuth } from "@/features/auth/auth-provider";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";
import { listMyOrders } from "@/services/firebase/orders";

export function OrdersClient() {
  const { user } = useAuth();
  const [state, setState] = useState({ status: "loading", orders: [] });

  useEffect(() => {
    let alive = true;
    listMyOrders(user.uid)
      .then((orders) => alive && setState({ status: "ready", orders }))
      .catch(() => alive && setState({ status: "error", orders: [] }));
    return () => {
      alive = false;
    };
  }, [user.uid]);

  return (
    <div className="max-w-3xl">
      {state.status === "loading" && (
        <div className="space-y-4" role="status" aria-label="Loading orders">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      )}
      {state.status === "error" && (
        <p role="alert" className="rounded-lg border border-destructive/40 p-4 text-sm">
          We could not load your orders. Please refresh and try again.
        </p>
      )}
      {state.status === "ready" && state.orders.length === 0 && (
        <EmptyState icon={ClipboardList} title="No orders yet" description="Your placed orders will show up here." href="/shop" actionLabel="Browse products" />
      )}
      {state.status === "ready" && state.orders.length > 0 && (
        <ul className="space-y-4">
          {state.orders.map((o) => (
            <li key={o.id}>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      <Link href={`/account/orders/${encodeURIComponent(o.id)}`} className="hover:underline">{o.reference}</Link>
                    </CardTitle>
                    <Badge variant="secondary">{o.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{formatDate(o.createdAt)}</p>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <ul className="space-y-1">
                    {o.items.map((i) => (
                      <li key={i.key} className="flex justify-between gap-3">
                        <span>
                          <Link href={`/product/${i.slug}`} className="font-semibold hover:underline">
                            {i.name}
                          </Link>{" "}
                          <span className="text-muted-foreground">
                            {[i.colorName, i.storage ? formatStorage(i.storage) : null].filter(Boolean).join(" / ")} &times; {i.qty}
                          </span>
                        </span>
                        <span>{formatPrice(i.unitPrice * i.qty)}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={`/account/orders/${encodeURIComponent(o.id)}`} className="inline-block text-xs font-semibold text-primary hover:underline">Track order</Link>
                  <p className="flex justify-between border-t pt-3 font-bold">
                    <span>Total (Cash on Delivery)</span>
                    <span>{formatPrice(o.totals.total)}</span>
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
