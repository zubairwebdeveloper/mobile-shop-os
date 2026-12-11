"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CartLine } from "@/components/cart/cart-line";
import { CouponForm } from "@/components/cart/coupon-form";
import { OrderSummary } from "@/components/cart/order-summary";
import { EmptyState } from "@/components/shared/empty-state";
import { calcTotals } from "@/lib/cart/pricing";
import { withBase } from "@/lib/tenant/path-mode";
import { useBase } from "@/providers/tenant-provider";
import { clearCart } from "@/store/slices/cart-slice";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/hooks/use-hydrated";

function isTyping(el) {
  if (!el) return false;
  const t = el.tagName;
  return (
    t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable
  );
}

export function CartClient() {
  const dispatch = useDispatch();
  const router = useRouter();
  const base = useBase();
  const reduce = useReducedMotion();
  const {
    items,
    coupon,
    hydrated: storeReady,
  } = useSelector((state) => state.cart);
  const hydrated = useHydrated() && storeReady;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const totals = useMemo(() => calcTotals(items, coupon), [items, coupon]);
  const hasItems = hydrated && items.length > 0;

  // "C" dabane par seedha checkout (typing ya dialog khula ho to nahi).
  useEffect(() => {
    if (!hasItems || confirmOpen) return;
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        router.push(withBase(base, "/checkout"));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasItems, confirmOpen, router, base]);

  if (!hydrated) {
    return (
      <div
        className="grid gap-8 lg:grid-cols-[1fr_24rem]"
        role="status"
        aria-label="Loading cart"
      >
        <div className="space-y-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Looks like you have not added anything yet. Explore our latest phones and accessories."
        href="/shop"
        actionLabel="Start shopping"
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            <motion.span
              key={totals.itemCount}
              initial={reduce ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-block font-semibold tabular-nums text-foreground"
            >
              {totals.itemCount}
            </motion.span>{" "}
            item{totals.itemCount === 1 ? "" : "s"} in your cart
          </p>
          <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <DialogTrigger
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "group/clr text-destructive hover:text-destructive",
              )}
            >
              <Trash2 className="transition-transform duration-300 group-hover/clr:-rotate-12 group-hover/clr:scale-110" />
              <span className="relative">
                Clear cart
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/clr:scale-x-100"
                />
              </span>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Clear your cart?</DialogTitle>
                <DialogDescription>
                  All items and any applied coupon will be removed. This cannot
                  be undone.
                </DialogDescription>
              </DialogHeader>
              <div className="flex justify-end gap-3">
                <DialogClose
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  Cancel
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={() => {
                    dispatch(clearCart());
                    setConfirmOpen(false);
                    toast("Cart cleared");
                  }}
                >
                  Yes, clear cart
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((item, i) => (
            <motion.div
              key={item.key}
              layout={reduce ? false : "position"}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: -40, scale: 0.97 }}
              transition={{
                duration: 0.3,
                delay: Math.min(i, 5) * 0.04,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group/line rounded-xl transition-shadow duration-300 hover:shadow-lg"
            >
              <CartLine item={item} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
        <CouponForm subtotal={totals.subtotal} issue={totals.couponIssue} />
        <OrderSummary
          totals={totals}
          coupon={coupon}
          footer={
            <>
              <Link
                href={withBase(base, "/checkout")}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group/co relative w-full overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95",
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/co:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  Proceed to checkout{" "}
                  <ArrowRight className="transition-transform duration-300 group-hover/co:translate-x-1.5" />
                  <kbd className="ml-1 hidden rounded border border-white/30 bg-white/10 px-1.5 font-mono text-[10px] font-semibold lg:inline">
                    C
                  </kbd>
                </span>
              </Link>
              <Link
                href={withBase(base, "/shop")}
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "group/cs w-full",
                )}
              >
                <span className="relative">
                  Continue shopping
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/cs:scale-x-100"
                  />
                </span>
              </Link>
            </>
          }
        />
      </div>
    </div>
  );
}
