"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";
import { listMyOrders } from "@/services/firebase/orders";

export function OrdersClient() {
  const { user } = useAuth();
  // Baqi account pages ki tarah wahi common hook, loading aur error states (pehle yahan alag se haath se likhe the).
  const { status, data, reload } = useOwnData(
    () => listMyOrders(user.uid),
    [user.uid],
  );
  const orders = Array.isArray(data) ? data : [];

  return (
    <div className="max-w-3xl">
      {status === "loading" && <LoadingList />}
      {status === "error" && <LoadError onRetry={reload} />}
      {status === "ready" && orders.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          description="Your placed orders will show up here."
          href="/shop"
          actionLabel="Browse products"
        />
      )}
      {status === "ready" && orders.length > 0 && (
        <ul className="space-y-4">
          {orders.map((o) => {
            const items = o.items ?? [];
            return (
              <li key={o.id}>
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-base">
                        <Link
                          href={`/account/orders/${encodeURIComponent(o.id)}`}
                          className="hover:underline"
                        >
                          {o.reference}
                        </Link>
                      </CardTitle>
                      <Badge
                        variant={
                          o.statusKey === "delivered" ? "mint" : "secondary"
                        }
                        className="capitalize"
                      >
                        {String(o.status ?? "").replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(o.createdAt)}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <ul className="space-y-1">
                      {items.map((i) => (
                        <li key={i.key} className="flex justify-between gap-3">
                          <span>
                            <Link
                              href={`/product/${i.slug}`}
                              className="font-semibold hover:underline"
                            >
                              {i.name}
                            </Link>{" "}
                            <span className="text-muted-foreground">
                              {[
                                i.colorName,
                                i.storage ? formatStorage(i.storage) : null,
                              ]
                                .filter(Boolean)
                                .join(" / ")}{" "}
                              &times; {i.qty}
                            </span>
                          </span>
                          <span className="shrink-0">
                            {formatPrice(i.unitPrice * i.qty)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href={`/account/orders/${encodeURIComponent(o.id)}`}
                      className="group/track inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Track order{" "}
                      <ArrowRight
                        aria-hidden="true"
                        className="size-3 transition-transform group-hover/track:translate-x-0.5 motion-reduce:transition-none"
                      />
                    </Link>
                    <p className="flex justify-between border-t pt-3 font-bold">
                      {/* Pehle har order par "Cash on Delivery" likha aata tha, chahe customer ne Easypaisa ya bank se diya ho. */}
                      <span>
                        Total{o.paymentMethod ? ` (${o.paymentMethod})` : ""}
                      </span>
                      <span>{formatPrice(o.totals?.total)}</span>
                    </p>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
