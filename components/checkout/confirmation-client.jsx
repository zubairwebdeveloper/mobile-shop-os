"use client";

import { useEffect, useState } from "react";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ClipboardList,
  Copy,
  Info,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/hooks/use-hydrated";

function isTyping(el) {
  if (!el) return false;
  const t = el.tagName;
  return (
    t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable
  );
}

function Kbd({ children }) {
  return (
    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
      {children}
    </kbd>
  );
}

// Tick ki lakeer khinchti hai + chhote tukde phailte hain (reduced-motion mein seedha tick).
function SuccessMark() {
  const reduce = useReducedMotion();
  const bits = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return {
      x: Math.cos(a) * (58 + (i % 3) * 14),
      y: Math.sin(a) * (58 + (i % 3) * 14),
      c: i % 2 ? "bg-primary" : "bg-accent",
      s: 4 + (i % 3) * 2,
    };
  });
  return (
    <div className="relative grid size-20 place-items-center">
      {!reduce &&
        bits.map((b, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className={cn("absolute rounded-full", b.c)}
            style={{ width: b.s, height: b.s }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 0 }}
            animate={{ x: b.x, y: b.y, opacity: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.35, ease: "easeOut" }}
          />
        ))}
      <motion.span
        initial={reduce ? false : { scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
        className="grid size-16 place-items-center rounded-full bg-accent/15 text-accent"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <motion.path
            d="M5 12.5l4.5 4.5L19 7.5"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
          />
        </svg>
      </motion.span>
    </div>
  );
}

function CopyReference({ value }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(String(value));
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error("Could not copy. Select the reference and copy it manually.");
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy reference ${value}`}
      className="group/cp inline-flex items-center gap-1.5 rounded-md font-display font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="relative">
        {value}
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/cp:scale-x-100"
        />
      </span>
      {done ? (
        <Check className="size-3.5 text-primary" />
      ) : (
        <Copy className="size-3.5 text-muted-foreground transition-transform duration-300 group-hover/cp:scale-110" />
      )}
    </button>
  );
}

function Rise({ children, delay = 0, className }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ConfirmationClient() {
  const base = useBase();
  const router = useRouter();
  const { last: order, hydrated: storeReady } = useSelector(
    (state) => state.orders,
  );
  const hydrated = useHydrated() && storeReady;
  const hasOrder = hydrated && !!order;

  // P: print, S: shopping jari rakho. Typing ke dauran band.
  useEffect(() => {
    if (!hasOrder) return;
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        window.print();
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        router.push(withBase(base, "/shop"));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasOrder, router, base]);

  if (!hydrated) return <Skeleton className="mx-auto h-96 max-w-3xl" />;

  if (!order) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No recent order found"
        description="Place an order from your cart and its confirmation will appear here."
        href="/shop"
        actionLabel="Browse products"
      />
    );
  }

  const { totals } = order;
  // Cash-on-delivery ho to "delivery par adaigi", warna dukaan payment verify karti hai.
  const cash = order.paymentMethodId
    ? order.paymentMethodId === "cod"
    : /cash/i.test(String(order.paymentMethod ?? ""));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col items-center text-center">
        <SuccessMark />
        <Rise delay={0.15}>
          <h2 className="mt-3 text-3xl font-extrabold">
            {order.source === "server" ? "Order placed" : "Order saved (demo)"}
          </h2>
          <p className="mt-2 text-muted-foreground">
            Reference <CopyReference value={order.reference} /> &middot;{" "}
            {formatDate(order.createdAt)}
          </p>
        </Rise>
      </div>

      <Rise delay={0.25}>
        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-sm"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          {order.source === "server" ? (
            <p className="text-muted-foreground">
              Your order has been sent to the shop. We will contact you to
              confirm delivery.{" "}
              {cash
                ? "Pay in cash when it arrives."
                : "The shop will confirm your payment before dispatch."}{" "}
              You can track it under{" "}
              <span className="font-semibold text-foreground">
                Account &rarr; Orders
              </span>
              .
            </p>
          ) : (
            <p className="text-muted-foreground">
              This is a demo confirmation stored on this device. The order has{" "}
              <span className="font-semibold text-foreground">not</span> been
              sent to the shop yet, and no payment has been taken.
            </p>
          )}
        </div>
      </Rise>

      <div className="grid gap-5 sm:grid-cols-2">
        <Rise delay={0.3}>
          <Tilt3D className="rounded-xl" max={4}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-base">Delivery to</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p className="font-semibold">{order.customer.name}</p>
                <p className="text-muted-foreground">{order.address.line}</p>
                <p className="text-muted-foreground">
                  {order.address.city}, {order.address.province}{" "}
                  {order.address.postalCode}
                </p>
                <p className="text-muted-foreground">{order.customer.phone}</p>
                <p className="text-muted-foreground">{order.customer.email}</p>
              </CardContent>
            </Card>
          </Tilt3D>
        </Rise>
        <Rise delay={0.36}>
          <Tilt3D className="rounded-xl" max={4}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-base">Payment</CardTitle>
                <CardDescription>{order.paymentMethod}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <Badge variant="secondary">{order.paymentStatus}</Badge>
                <p className="text-muted-foreground">Status: {order.status}</p>
                {order.couponCode && (
                  <p className="text-muted-foreground">
                    Coupon: {order.couponCode}
                  </p>
                )}
                {order.notes && (
                  <p className="text-muted-foreground">Notes: {order.notes}</p>
                )}
              </CardContent>
            </Card>
          </Tilt3D>
        </Rise>
      </div>

      <Rise delay={0.42}>
        <Card className="py-2">
          <CardContent className="px-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((i) => (
                  <TableRow key={i.key}>
                    <TableCell>
                      <p className="font-semibold">{i.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {[
                          i.colorName,
                          i.ram ? `${i.ram}GB RAM` : null,
                          i.storage ? formatStorage(i.storage) : null,
                        ]
                          .filter(Boolean)
                          .join(" / ")}
                      </p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {i.qty}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatPrice(i.unitPrice * i.qty)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <dl className="space-y-2 border-t p-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(totals.subtotal)}</dd>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-accent">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">
                    - {formatPrice(totals.discount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd>
                  {totals.shipping === 0
                    ? "Free"
                    : formatPrice(totals.shipping)}
                </dd>
              </div>
              <div className="flex justify-between border-t pt-3 font-heading text-base font-bold">
                <dt>{cash ? "Total due on delivery" : "Total"}</dt>
                <dd className="tabular-nums">{formatPrice(totals.total)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </Rise>

      <Rise delay={0.48} className="print:hidden">
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href={withBase(base, "/shop")}
            className={cn(
              buttonVariants({ size: "lg" }),
              "group/cs relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95",
            )}
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cs:scale-x-100"
            />
            <span className="relative flex items-center gap-2">
              Continue shopping{" "}
              <ArrowRight className="transition-transform duration-300 group-hover/cs:translate-x-1.5" />
            </span>
          </Link>
          <Link
            href={withBase(base, "/")}
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "group/hm",
            )}
          >
            <span className="relative">
              Back to home
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/hm:scale-x-100"
              />
            </span>
          </Link>
          <Button
            type="button"
            size="lg"
            variant="ghost"
            onClick={() => window.print()}
            className="group/pr"
          >
            <Printer className="transition-transform duration-300 group-hover/pr:-translate-y-0.5" />{" "}
            Print
          </Button>
        </div>
        <p className="mt-3 hidden text-center text-xs text-muted-foreground sm:block">
          <Kbd>S</Kbd> continue shopping · <Kbd>P</Kbd> print
        </p>
      </Rise>
    </div>
  );
}
