"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Link2,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PriceTag } from "@/components/product/price-tag";
import { ProductPhoto } from "@/components/product/product-photo";
import { RatingStars } from "@/components/product/rating-stars";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { useShoppingActions } from "@/hooks/use-cart-actions";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { specLine } from "@/lib/catalog/spec-line";
import { cn } from "@/lib/utils";

function Kbd({ children }) {
  return (
    <kbd className="hidden rounded border bg-background/70 px-1 text-[10px] font-medium uppercase text-muted-foreground sm:inline">
      {children}
    </kbd>
  );
}

// Card se hi product dekhna: tasveer, price, spec line, cart mein daalna (default variant) ya poora page.
// Shortcuts (dialog khula ho): A = add to cart, F = full details, L = link copy.
export function QuickView({ product, open, onOpenChange }) {
  const { addToCart } = useShoppingActions();
  const base = useBase();
  const reduce = useReducedMotion();
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hex, setHex] = useState(null); // swatch = illustration ka rang preview (asli photo par asar nahi)
  const specs = specLine(product);
  const out = product.stock <= 0;
  const low = !out && product.stock <= 5;
  const colors = Array.isArray(product.colors)
    ? product.colors.filter((c) => c?.hex)
    : [];
  const href = withBase(base, `/product/${product.slug}`);
  const hasDeal = product.compareAtPrice > product.price;

  function add() {
    if (out) return;
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${href}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard block ho to chup chaap */
    }
  }

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "a") add();
      else if (k === "l") copyLink();
      else if (k === "f") {
        onOpenChange(false);
        window.location.assign(href);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product?.slug, out]);

  const item = (i) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, delay: 0.08 + i * 0.05 },
        };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-1/2 max-h-[90dvh] max-w-3xl -translate-y-1/2 overflow-y-auto p-0 sm:p-0">
        <div className="grid sm:grid-cols-2">
          <div className="relative bg-muted/60 p-6">
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_40%,hsl(var(--primary)/0.14),transparent)]"
            />
            {hasDeal && (
              <span className="absolute left-4 top-4 z-10 rounded-full bg-destructive px-2.5 py-1 text-xs font-bold text-white shadow">
                -
                {Math.round((1 - product.price / product.compareAtPrice) * 100)}
                %
              </span>
            )}
            <Tilt3D max={8} className="rounded-2xl">
              <ProductPhoto
                product={product}
                colorHex={hex ?? undefined}
                label={product.name}
                className="relative mx-auto aspect-square max-w-xs bg-transparent"
              />
            </Tilt3D>
          </div>

          <div className="space-y-4 p-6">
            <motion.div {...item(0)}>
              <DialogHeader className="space-y-1 text-left">
                <p className="text-sm text-muted-foreground">
                  {product.brandName || product.brand}
                </p>
                <DialogTitle className="font-heading text-2xl leading-tight font-extrabold">
                  {product.name}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Quick view of {product.name}
                </DialogDescription>
              </DialogHeader>
            </motion.div>

            <motion.div {...item(1)} className="space-y-3">
              {product.reviewCount > 0 && (
                <RatingStars
                  rating={product.rating}
                  count={product.reviewCount}
                />
              )}
              <PriceTag
                price={product.price}
                compareAtPrice={product.compareAtPrice}
                size="lg"
              />
            </motion.div>

            <motion.div {...item(2)} className="space-y-3">
              {specs && (
                <p className="text-sm text-muted-foreground">{specs}</p>
              )}
              {product.summary && (
                <p className="line-clamp-3 text-sm text-muted-foreground">
                  {product.summary}
                </p>
              )}

              {colors.length > 1 && (
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                    Colours
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {colors.slice(0, 6).map((c) => (
                      <li key={c.hex}>
                        <button
                          type="button"
                          aria-label={c.name || c.hex}
                          title={c.name || c.hex}
                          aria-pressed={hex === c.hex}
                          onClick={() =>
                            setHex((h) => (h === c.hex ? null : c.hex))
                          }
                          className={cn(
                            "size-6 rounded-full border-2 border-background shadow ring-1 ring-border outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring",
                            hex === c.hex && "scale-110 ring-2 ring-primary",
                          )}
                          style={{ background: c.hex }}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>

            <motion.div {...item(3)} className="space-y-1.5">
              <p
                className={cn(
                  "text-sm font-semibold",
                  out
                    ? "text-destructive"
                    : low
                      ? "text-amber-500"
                      : "text-accent",
                )}
              >
                {out
                  ? "Out of stock"
                  : low
                    ? `Only ${product.stock} left`
                    : "In stock"}
              </p>
              {low && (
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  aria-hidden
                >
                  <motion.div
                    className="h-full origin-left rounded-full bg-amber-400"
                    style={{ width: `${(product.stock / 5) * 100}%` }}
                    initial={reduce ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                  />
                </div>
              )}
            </motion.div>

            <motion.div {...item(4)} className="flex flex-wrap gap-3 pt-1">
              <Button
                className="group/add relative overflow-hidden rounded-full px-6 transition-transform active:scale-95"
                disabled={out}
                onClick={add}
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/25 opacity-0 transition-all duration-700 group-hover/add:translate-x-[460%] group-hover/add:opacity-100 motion-reduce:hidden"
                />
                {added ? <Check /> : <ShoppingBag />}{" "}
                {added ? "Added" : "Add to cart"} <Kbd>A</Kbd>
              </Button>
              <Link
                href={href}
                onClick={() => onOpenChange(false)}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "group/full rounded-full px-6",
                )}
              >
                <span className="relative">
                  Full details
                  <span
                    aria-hidden
                    className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/full:scale-x-100"
                  />
                </span>
                <ArrowRight className="size-4 transition-transform group-hover/full:translate-x-1" />{" "}
                <Kbd>F</Kbd>
              </Link>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                {copied ? (
                  <Check className="size-4 text-emerald-500" />
                ) : (
                  <Link2 className="size-4" />
                )}
                {copied ? "Link copied" : "Copy link"} <Kbd>L</Kbd>
              </button>
            </motion.div>

            {(product.warranty || !out) && (
              <motion.ul
                {...item(5)}
                className="space-y-1.5 border-t pt-3 text-xs text-muted-foreground"
              >
                {product.warranty && (
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="break-words">{product.warranty}</span>
                  </li>
                )}
                {!out && (
                  <li className="flex items-center gap-2">
                    <Truck className="size-4 shrink-0 text-primary" />
                    Delivery options at checkout
                  </li>
                )}
              </motion.ul>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
