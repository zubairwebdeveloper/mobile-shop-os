"use client";

import Link from "next/link";
import { useDispatch } from "react-redux";
import { motion, useReducedMotion } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CartThumb } from "@/components/cart/cart-thumb";
import { removeItem, setQty } from "@/store/slices/cart-slice";
import { withBase } from "@/lib/tenant/path-mode";
import { useBase } from "@/providers/tenant-provider";
import { formatPrice, formatStorage } from "@/lib/utils/format";
import { getBrandName } from "@/services/catalog";
import { cn } from "@/lib/utils";

// Qty/total badalne par number halka neeche gir kar badalta hai.
function Tick({ k, children, className }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      key={k}
      initial={reduce ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn("inline-block", className)}
    >
      {children}
    </motion.span>
  );
}

export function CartLine({ item }) {
  const dispatch = useDispatch();
  const base = useBase();
  const reduce = useReducedMotion();
  const variant = [
    item.colorName,
    item.ram ? `${item.ram}GB RAM` : null,
    item.storage ? formatStorage(item.storage) : null,
  ]
    .filter(Boolean)
    .join(" / ");
  const atMax = item.qty >= item.maxStock;
  const left = item.maxStock - item.qty;
  const href = withBase(base, `/product/${item.slug}`);

  return (
    <Card className="group/cl flex-row items-center gap-4 border-0 bg-card p-3 shadow-none ring-1 ring-border transition-all duration-300 hover:ring-primary/40 sm:gap-6 sm:p-4">
      <Link
        href={href}
        className="w-24 shrink-0 overflow-hidden rounded-xl [perspective:600px] sm:w-28"
        aria-label={item.name}
      >
        <span className="block transition-transform duration-500 [transform-style:preserve-3d] group-hover/cl:scale-105 motion-safe:group-hover/cl:[transform:rotateY(-6deg)_rotateX(3deg)_scale(1.05)]">
          <CartThumb item={item} className="rounded-xl" />
        </span>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-xs text-muted-foreground">
            {getBrandName(item.brand)}
          </p>
          <Link
            href={href}
            className="group/nm block font-heading font-bold transition-colors hover:text-primary"
          >
            <span className="relative">
              {item.name}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-0.5 w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover/nm:scale-x-100"
              />
            </span>
          </Link>
          <p className="text-xs text-muted-foreground">{variant}</p>
          <p className="text-sm font-semibold">{formatPrice(item.unitPrice)}</p>
          {left <= 2 && (
            <p
              className={cn(
                "text-xs font-medium",
                atMax
                  ? "text-destructive"
                  : "text-amber-600 dark:text-amber-400",
              )}
            >
              {atMax
                ? `Maximum available (${item.maxStock})`
                : `Only ${left} more available`}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
          <div
            className="flex items-center gap-1 rounded-full border bg-card"
            role="group"
            aria-label={`Quantity for ${item.name}`}
          >
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Decrease quantity"
              disabled={item.qty <= 1}
              className="transition-transform duration-150 active:scale-75"
              onClick={() =>
                dispatch(setQty({ key: item.key, qty: item.qty - 1 }))
              }
            >
              <Minus />
            </Button>
            <span
              className="min-w-8 text-center text-sm font-semibold tabular-nums"
              aria-live="polite"
            >
              <Tick k={item.qty}>{item.qty}</Tick>
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Increase quantity"
              className={cn(
                "transition-transform duration-150 active:scale-75",
                atMax && "opacity-50",
              )}
              onClick={() => {
                if (atMax)
                  toast.info(`Only ${item.maxStock} available for this item`);
                else dispatch(setQty({ key: item.key, qty: item.qty + 1 }));
              }}
            >
              <Plus />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display font-bold tabular-nums">
              <Tick k={item.unitPrice * item.qty}>
                {formatPrice(item.unitPrice * item.qty)}
              </Tick>
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${item.name}`}
              className="group/rm transition-colors hover:text-destructive"
              onClick={() => {
                dispatch(removeItem(item.key));
                toast("Item removed from cart");
              }}
            >
              <Trash2
                className={cn(
                  !reduce &&
                    "transition-transform duration-300 group-hover/rm:-rotate-12 group-hover/rm:scale-110",
                )}
              />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
