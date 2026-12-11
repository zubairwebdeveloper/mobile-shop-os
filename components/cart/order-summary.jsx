"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "framer-motion";
import { PartyPopper, Truck } from "lucide-react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatPrice } from "@/lib/utils/format";

// Qeemat badalne par purani se nayi tak ginti (pehli baar seedha dikhti hai).
function AnimatedPrice({ value, className }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce || from.current === value) {
      from.current = value;
      setShown(value);
      return;
    }
    const controls = animate(from.current, value, {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setShown(Math.round(v)),
      onComplete: () => {
        from.current = value;
        setShown(value);
      },
    });
    return () => {
      from.current = value;
      controls.stop();
    };
  }, [value, reduce]);
  return <span className={className}>{formatPrice(shown)}</span>;
}

export function OrderSummary({
  totals,
  coupon,
  title = "Order summary",
  children,
  footer,
}) {
  const reduce = useReducedMotion();
  return (
    <div className="h-fit [perspective:1100px] lg:sticky lg:top-24">
      <Card className="relative h-fit overflow-hidden border-0 bg-muted/60 shadow-none transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(1deg)_rotateY(-1deg)_translateY(-2px)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-primary/10 blur-3xl"
        />
        <CardHeader className="relative">
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent className="relative space-y-3 text-sm">
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">
                Subtotal ({totals.itemCount} items)
              </dt>
              <dd className="font-semibold tabular-nums">
                <AnimatedPrice value={totals.subtotal} />
              </dd>
            </div>
            <AnimatePresence initial={false}>
              {totals.discount > 0 && (
                <motion.div
                  key="discount"
                  initial={reduce ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduce ? undefined : { opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex justify-between overflow-hidden text-accent"
                >
                  <dt>Discount{coupon ? ` (${coupon.code})` : ""}</dt>
                  <dd className="font-semibold tabular-nums">
                    - <AnimatedPrice value={totals.discount} />
                  </dd>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="font-semibold">
                {totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}
              </dd>
            </div>
          </dl>

          {totals.itemCount > 0 &&
            (totals.amountToFreeShipping > 0 || totals.shipping === 0) &&
            (() => {
              const goal =
                totals.subtotal - totals.discount + totals.amountToFreeShipping;
              const pct =
                goal > 0
                  ? Math.min(
                      100,
                      Math.round(
                        ((goal - totals.amountToFreeShipping) / goal) * 100,
                      ),
                    )
                  : 100;
              const done = totals.amountToFreeShipping <= 0;
              return (
                <div className="rounded-xl bg-card p-3 text-xs text-muted-foreground">
                  <p className="flex items-start gap-2">
                    {done ? (
                      <PartyPopper className="mt-0.5 size-4 shrink-0 text-accent" />
                    ) : (
                      <Truck className="mt-0.5 size-4 shrink-0 text-accent" />
                    )}
                    {totals.amountToFreeShipping > 0
                      ? `Add ${formatPrice(totals.amountToFreeShipping)} more for free delivery.`
                      : "You have free delivery on this order."}
                  </p>
                  <div
                    className="relative mt-3 h-1.5 rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progress to free delivery"
                  >
                    <div className="h-full overflow-hidden rounded-full">
                      <div
                        className="relative h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
                        style={{ width: `${pct}%` }}
                      >
                        {!reduce && !done && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-0 right-0 w-8 animate-pulse bg-white/40"
                          />
                        )}
                      </div>
                    </div>
                    {/* Truck bar ke saath aage badhta hai */}
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 -translate-y-1/2 transition-[left] duration-700 ease-out"
                      style={{
                        left: `calc(${pct}% - ${pct === 100 ? 14 : 7}px)`,
                      }}
                    >
                      <span className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground shadow">
                        <Truck className="size-2.5" />
                      </span>
                    </span>
                  </div>
                </div>
              );
            })()}

          <Separator />
          <div className="flex items-baseline justify-between">
            <span className="font-heading font-bold">Total</span>
            <AnimatedPrice
              value={totals.total}
              className="font-display text-3xl font-bold tracking-tight tabular-nums"
            />
          </div>
          {children}
        </CardContent>
        {footer && (
          <CardFooter className="relative flex-col items-stretch gap-3">
            {footer}
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
