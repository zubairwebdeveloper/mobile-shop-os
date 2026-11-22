"use client";

import Link from "next/link";
import { CheckCircle2, Circle, MessageCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { buildTimeline } from "@/lib/orders/timeline";
import { cn } from "@/lib/utils";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";
import { whatsAppLink } from "@/lib/whatsapp";
import { useSite } from "@/providers/tenant-provider";
import { getMyOrder } from "@/services/firebase/account";

export function OrderDetailClient({ orderId }) {
  const WHATSAPP_NUMBER = useSite().whatsapp;
  const { user } = useAuth();
  const { status, data: order } = useOwnData(() => getMyOrder(user.uid, decodeURIComponent(orderId)), [user.uid, orderId]);

  if (status === "loading") return <LoadingList />;
  if (status === "error") return <LoadError />;
  if (!order) {
    return (
      <p role="status" className="rounded-lg border border-dashed p-6 text-sm">
        We could not find that order in your account. <Link href="/account/orders" className="font-semibold text-primary underline">Back to orders</Link>
      </p>
    );
  }

  const steps = buildTimeline(order);
  const wa = whatsAppLink(WHATSAPP_NUMBER, `Hi, I have a question about my order ${order.reference}.`);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
              {order.reference}
              <Badge variant="secondary">{order.status}</Badge>
            </CardTitle>
            <p className="text-xs text-muted-foreground">Placed on {formatDate(order.createdAt)}</p>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4" aria-label="Order progress">
              {steps.map((s) => (
                <li key={s.key} className="flex items-start gap-3" aria-current={s.state === "current" ? "step" : undefined}>
                  {s.state === "cancelled" ? (
                    <XCircle className="mt-0.5 size-5 text-destructive" aria-hidden="true" />
                  ) : s.state === "done" || s.state === "current" ? (
                    <CheckCircle2 className={cn("mt-0.5 size-5", s.state === "current" ? "text-primary" : "text-accent")} aria-hidden="true" />
                  ) : (
                    <Circle className="mt-0.5 size-5 text-muted-foreground" aria-hidden="true" />
                  )}
                  <div>
                    <p className={cn("text-sm font-semibold", s.state === "upcoming" && "text-muted-foreground")}>{s.label}</p>
                    {s.at && <p className="text-xs text-muted-foreground">{formatDate(s.at)}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {order.items.map((i) => (
              <div key={i.key} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <Link href={`/product/${i.slug}`} className="font-semibold hover:underline">{i.name}</Link>{" "}
                  <span className="text-muted-foreground">
                    {[i.colorName, i.storage ? formatStorage(i.storage) : null].filter(Boolean).join(" / ")} &times; {i.qty}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  {order.statusKey === "delivered" && (
                    <Link href={`/account/reviews?product=${encodeURIComponent(i.productId)}`} className="text-xs font-semibold text-primary hover:underline">Write a review</Link>
                  )}
                  {formatPrice(i.unitPrice * i.qty)}
                </span>
              </div>
            ))}
            {order.deviceAssignments.length > 0 && (
              <p className="border-t pt-3 text-xs text-muted-foreground">
                IMEI: <span className="font-mono">{order.deviceAssignments.map((a) => a.imei).join(", ")}</span>
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            <p className="flex justify-between"><span className="text-muted-foreground">Subtotal</span>{formatPrice(order.totals.subtotal)}</p>
            {order.totals.discount > 0 && <p className="flex justify-between"><span className="text-muted-foreground">Discount</span>- {formatPrice(order.totals.discount)}</p>}
            <p className="flex justify-between"><span className="text-muted-foreground">Delivery</span>{order.totals.shipping === 0 ? "Free" : formatPrice(order.totals.shipping)}</p>
            <p className="flex justify-between border-t pt-2 font-bold"><span>Total</span>{formatPrice(order.totals.total)}</p>
            <p className="text-xs text-muted-foreground">{order.paymentMethod} · {order.paymentStatus}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Delivery address</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>{order.customer?.name}</p>
            <p>{order.address?.line}</p>
            <p>{order.address?.city}, {order.address?.province} {order.address?.postalCode}</p>
          </CardContent>
        </Card>
        <div className="flex flex-wrap gap-2">
          <Link href={`/account/support?order=${encodeURIComponent(order.reference)}`} className={cn(buttonVariants({ variant: "outline" }))}>Get help with this order</Link>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }))}>
              <MessageCircle className="size-4" /> WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
