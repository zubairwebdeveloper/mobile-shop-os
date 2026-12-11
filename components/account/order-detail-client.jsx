"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Circle,
  Copy,
  MessageCircle,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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

// Galat URL (jaise "%E0%A4%A") par decodeURIComponent throw karta hai; us par page toot jata tha.
function safeDecode(v) {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

export function OrderDetailClient({ orderId }) {
  const WHATSAPP_NUMBER = useSite().whatsapp;
  const { user } = useAuth();
  const {
    status,
    data: order,
    reload,
  } = useOwnData(
    () => getMyOrder(user.uid, safeDecode(orderId)),
    [user.uid, orderId],
  );
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (status === "loading") return <LoadingList />;
  if (status === "error") return <LoadError onRetry={reload} />;
  if (!order) {
    return (
      <p role="status" className="rounded-lg border border-dashed p-6 text-sm">
        We could not find that order in your account.{" "}
        <Link
          href="/account/orders"
          className="font-semibold text-primary underline"
        >
          Back to orders
        </Link>
      </p>
    );
  }

  const steps = buildTimeline(order) ?? [];
  const items = order.items ?? [];
  const assignments = order.deviceAssignments ?? [];
  const totals = order.totals ?? {};
  const wa = whatsAppLink(
    WHATSAPP_NUMBER,
    `Hi, I have a question about my order ${order.reference}.`,
  );

  async function copyRef() {
    try {
      await navigator.clipboard.writeText(order.reference);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      /* copy na ho to koi baat nahi, reference screen par likha hai */
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
              <span className="inline-flex items-center gap-1.5">
                {order.reference}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={copyRef}
                  aria-label="Copy order reference"
                >
                  {copied ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </Button>
              </span>
              <Badge variant="secondary" className="capitalize">
                {String(order.status ?? "").replace(/_/g, " ")}
              </Badge>
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Placed on {formatDate(order.createdAt)}
            </p>
          </CardHeader>
          <CardContent>
            <ol className="space-y-0" aria-label="Order progress">
              {steps.map((s, idx) => {
                const last = idx === steps.length - 1;
                const done = s.state === "done";
                return (
                  <li
                    key={s.key}
                    className={cn(
                      "relative flex items-start gap-3 pb-5",
                      last && "pb-0",
                      // Do steps ke beech seedhi lakeer; poore ho chuke steps ki lakeer primary rang ki.
                      !last &&
                        "before:absolute before:top-6 before:bottom-0 before:left-[9px] before:w-px",
                      !last &&
                        (done ? "before:bg-primary/60" : "before:bg-border"),
                    )}
                    aria-current={s.state === "current" ? "step" : undefined}
                  >
                    {s.state === "cancelled" ? (
                      <XCircle
                        className="relative mt-0.5 size-5 shrink-0 bg-card text-destructive"
                        aria-hidden="true"
                      />
                    ) : s.state === "done" || s.state === "current" ? (
                      <CheckCircle2
                        className={cn(
                          "relative mt-0.5 size-5 shrink-0 bg-card",
                          s.state === "current"
                            ? "text-primary"
                            : "text-accent",
                        )}
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="relative mt-0.5 size-5 shrink-0 bg-card text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          s.state === "upcoming" && "text-muted-foreground",
                        )}
                      >
                        {s.label}
                      </p>
                      {s.at && (
                        <p className="text-xs text-muted-foreground">
                          {formatDate(s.at)}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {items.map((i) => (
              <div
                key={i.key}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  <Link
                    href={`/product/${i.slug}`}
                    className="font-semibold hover:underline"
                  >
                    {i.name}
                  </Link>{" "}
                  <span className="text-muted-foreground">
                    {[i.colorName, i.storage ? formatStorage(i.storage) : null]
                      .filter(Boolean)
                      .join(" / ")}{" "}
                    &times; {i.qty}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  {order.statusKey === "delivered" && (
                    <Link
                      href={`/account/reviews?product=${encodeURIComponent(i.productId)}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Write a review
                    </Link>
                  )}
                  {formatPrice(i.unitPrice * i.qty)}
                </span>
              </div>
            ))}
            {assignments.length > 0 && (
              <p className="border-t pt-3 text-xs text-muted-foreground">
                IMEI:{" "}
                <span className="font-mono break-all">
                  {assignments.map((a) => a.imei).join(", ")}
                </span>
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
            <p className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              {formatPrice(totals.subtotal)}
            </p>
            {totals.discount > 0 && (
              <p className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>-{" "}
                {formatPrice(totals.discount)}
              </p>
            )}
            <p className="flex justify-between">
              <span className="text-muted-foreground">Delivery</span>
              {totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}
            </p>
            <p className="flex justify-between border-t pt-2 font-bold">
              <span>Total</span>
              {formatPrice(totals.total)}
            </p>
            <p className="text-xs text-muted-foreground">
              {order.paymentMethod} · {order.paymentStatus}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Delivery address</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>{order.customer?.name}</p>
            <p>{order.address?.line}</p>
            <p>
              {[
                order.address?.city,
                [order.address?.province, order.address?.postalCode]
                  .filter(Boolean)
                  .join(" "),
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          </CardContent>
        </Card>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/account/support?order=${encodeURIComponent(order.reference)}`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Get help with this order
          </Link>
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
