"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  Eye,
  GitCompareArrows,
  Heart,
  ShoppingBag,
} from "lucide-react";
import { useSelector } from "react-redux";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductPhoto } from "@/components/product/product-photo";
import { QuickView } from "@/components/product/quick-view";
import { RatingStars } from "@/components/product/rating-stars";
import { PriceTag } from "@/components/product/price-tag";
import { useShoppingActions } from "@/hooks/use-cart-actions";
import { useHydrated } from "@/hooks/use-hydrated";
import { useBase, useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { installmentOptions } from "@/lib/payments/installments";
import { specLine } from "@/lib/catalog/spec-line";
import { discountPercent, formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import { getBrandName } from "@/services/catalog";

function stockLabel(stock) {
  if (stock <= 0) return { text: "Out of stock", tone: "text-destructive" };
  if (stock <= 5)
    return {
      text: `Only ${stock} left`,
      tone: "text-amber-600 dark:text-amber-400",
    };
  return null; // "In stock" har card par likhna shor hai
}

const BURST = [0, 1, 2, 3, 4, 5].map((i) => {
  const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
  return { x: Math.cos(a) * 26, y: Math.sin(a) * 26 };
});

export function ProductCard({ product }) {
  const site = useSite();
  const base = useBase();
  const href = withBase(base, `/product/${product.slug}`);
  const stock = stockLabel(product.stock);
  const { addToCart, toggleWish, toggleComparison } = useShoppingActions();
  const ready = useHydrated();
  const wishedStored = useSelector((s) => s.wishlist.ids.includes(product.id));
  const slots = useSelector((s) => s.comparison.slots);
  const wished = ready && wishedStored;
  const compared = ready && slots.includes(product.id);
  const canCompare =
    product.category === "smartphones" || product.shape === "phone";
  const specs = specLine(product);
  const plans = installmentOptions(product.price, site.installments);
  const monthly = plans.length > 0 ? plans[plans.length - 1] : null; // sab se lambi muddat = sab se kam qist
  const off = discountPercent(product.price, product.compareAtPrice);
  const saved = off > 0 ? product.compareAtPrice - product.price : 0;
  const second = product.images?.[1];
  const colors = Array.isArray(product.colors)
    ? product.colors.filter((c) => c?.hex)
    : [];
  const reduce = useReducedMotion();
  const [added, setAdded] = useState(false);
  const [quick, setQuick] = useState(false);
  const [burst, setBurst] = useState(0);
  const [hex, setHex] = useState(null); // swatch par hover = illustration ka rang badalta hai (asli photo par asar nahi)
  const timer = useRef(null);
  // 3D tilt + glare: sirf mouse/pen par, touch aur reduced-motion par band.
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotateY = useSpring(
    useTransform(mx, [0, 1], reduce ? [0, 0] : [-7, 7]),
    { stiffness: 220, damping: 22 },
  );
  const rotateX = useSpring(
    useTransform(my, [0, 1], reduce ? [0, 0] : [7, -7]),
    { stiffness: 220, damping: 22 },
  );
  const glareX = useTransform(mx, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(my, [0, 1], ["0%", "100%"]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgb(255 255 255 / 0.18), transparent 55%)`;
  const onMove = (e) => {
    if (reduce || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const onAdd = () => {
    addToCart(product);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1400);
  };

  return (
    <article className="group relative h-full" style={{ perspective: 900 }}>
      <motion.div
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="flex h-full flex-col rounded-2xl border border-transparent px-4 py-4 pb-5 transition-all duration-300 hover:border-primary/20 hover:bg-card hover:shadow-xl"
      >
        <div className="relative overflow-hidden rounded-2xl bg-muted/60">
          <motion.span
            aria-hidden="true"
            style={{ background: glare }}
            className="pointer-events-none absolute inset-0 z-[5] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
          {/* hover par chamak ki patti */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 z-[6] w-1/2 -skew-x-12 bg-white/25 opacity-0 transition-all duration-700 ease-out group-hover:left-full group-hover:opacity-100"
          />
          <Link href={href} aria-label={product.name} tabIndex={-1}>
            <ProductPhoto
              product={product}
              colorHex={hex ?? undefined}
              label={product.name}
              className="bg-transparent p-3 transition-transform duration-500 group-hover:scale-[1.06]"
            />
            {second && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={second}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 size-full bg-card object-contain p-3 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            )}
          </Link>
          {off > 0 && (
            <span className="absolute bottom-2.5 left-2.5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground shadow-sm transition-transform duration-300 group-hover:scale-110">
              -{off}%
            </span>
          )}
          {product.badge && (
            <Badge
              className="absolute top-2.5 left-2.5"
              variant={product.condition === "New" ? "default" : "secondary"}
            >
              {product.badge}
            </Badge>
          )}
          <div
            className="absolute top-2 right-2 z-10 flex flex-col gap-1.5"
            style={{ transform: "translateZ(30px)" }}
          >
            <div className="relative">
              {/* dil par click: chhote dil phailte hain */}
              {burst > 0 &&
                !reduce &&
                BURST.map((b, i) => (
                  <motion.span
                    key={`${burst}-${i}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 -mt-1.5 -ml-1.5 text-destructive"
                    initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
                    animate={{ x: b.x, y: b.y, opacity: 0, scale: 1 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                  >
                    <Heart className="size-3 fill-current" />
                  </motion.span>
                ))}
              <Button
                variant="outline"
                size="icon-sm"
                className="rounded-full border-transparent bg-card/90 backdrop-blur transition-transform duration-200 active:scale-90"
                aria-label={
                  wished
                    ? `Remove ${product.name} from wishlist`
                    : `Add ${product.name} to wishlist`
                }
                aria-pressed={wished}
                onClick={() => {
                  if (!wished) setBurst((n) => n + 1);
                  toggleWish(product, wished);
                }}
              >
                <motion.span
                  key={String(wished)}
                  initial={false}
                  animate={
                    reduce || !wished ? { scale: 1 } : { scale: [1, 1.4, 1] }
                  }
                  transition={{ duration: 0.35 }}
                  className="grid place-items-center"
                >
                  <Heart
                    className={cn(
                      wished && "fill-destructive text-destructive",
                    )}
                  />
                </motion.span>
              </Button>
            </div>
            <Button
              variant="outline"
              size="icon-sm"
              className="rounded-full border-transparent bg-card/90 backdrop-blur md:translate-x-2 md:opacity-0 md:transition-all md:group-hover:translate-x-0 md:group-hover:opacity-100 md:focus-visible:translate-x-0 md:focus-visible:opacity-100"
              aria-label={`Quick view ${product.name}`}
              onClick={() => setQuick(true)}
            >
              <Eye />
            </Button>
            {canCompare && (
              <Button
                variant="outline"
                size="icon-sm"
                className={cn(
                  "rounded-full border-transparent bg-card/90 backdrop-blur md:transition-all",
                  compared
                    ? "border-primary text-primary"
                    : "md:translate-x-2 md:opacity-0 md:delay-75 md:group-hover:translate-x-0 md:group-hover:opacity-100 md:focus-visible:translate-x-0 md:focus-visible:opacity-100",
                )}
                aria-label={
                  compared
                    ? `Remove ${product.name} from comparison`
                    : `Compare ${product.name}`
                }
                aria-pressed={compared}
                onClick={() => toggleComparison(product, slots)}
              >
                <GitCompareArrows />
              </Button>
            )}
          </div>
        </div>

        <div
          className="flex flex-1 flex-col gap-1.5 px-0.5 pt-3"
          style={{ transform: "translateZ(12px)" }}
        >
          <p className="truncate text-xs text-muted-foreground">
            {product.brandName || getBrandName(product.brand)}
            {product.condition !== "New" && (
              <span className="font-medium text-accent">
                {" "}
                · {product.condition}
              </span>
            )}
          </p>
          <Link
            href={href}
            className="line-clamp-2 font-heading text-[15px] leading-snug font-bold transition-colors after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:outline-none"
          >
            <span className="bg-gradient-to-r from-primary to-primary bg-[length:0%_2px] bg-bottom bg-no-repeat transition-[background-size] duration-300 group-hover:bg-[length:100%_2px]">
              {product.name}
            </span>
          </Link>
          {specs && <p className="text-xs text-muted-foreground">{specs}</p>}
          {colors.length > 1 && (
            <ul
              className="relative z-10 flex items-center gap-1.5"
              aria-label="Available colours"
            >
              {colors.slice(0, 4).map((c) => (
                <li key={c.name ?? c.hex}>
                  <span
                    title={c.name}
                    onPointerEnter={() => setHex(c.hex)}
                    onPointerLeave={() => setHex(null)}
                    className={cn(
                      "block size-4 rounded-full border border-border shadow-sm ring-offset-1 ring-offset-card transition-transform duration-200 hover:scale-125 hover:ring-2 hover:ring-primary",
                      hex === c.hex && "ring-2 ring-primary",
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="sr-only">{c.name}</span>
                </li>
              ))}
              {colors.length > 4 && (
                <li className="text-[11px] font-medium text-muted-foreground">
                  +{colors.length - 4}
                </li>
              )}
            </ul>
          )}
          {product.reviewCount > 0 && (
            <RatingStars rating={product.rating} count={product.reviewCount} />
          )}
          <PriceTag
            price={product.price}
            compareAtPrice={product.compareAtPrice}
          />
          {saved > 0 && (
            <p className="text-xs font-medium text-accent">
              You save {formatPrice(saved)}
            </p>
          )}
          {monthly && (
            <p className="text-xs text-muted-foreground">
              or {formatPrice(monthly.monthly)}/mo for {monthly.months} months
            </p>
          )}

          {product.stock > 0 && product.stock <= 5 && (
            <div
              className="h-1 overflow-hidden rounded-full bg-muted"
              role="presentation"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-amber-500"
                style={{ width: `${(product.stock / 5) * 100}%` }}
              />
            </div>
          )}

          <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            {stock ? (
              <span className={cn("text-xs font-semibold", stock.tone)}>
                {stock.text}
              </span>
            ) : (
              <span />
            )}
            <div className="relative z-10">
              {added && !reduce && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 animate-ping rounded-full bg-primary/40"
                />
              )}
              <Button
                size="sm"
                variant="outline"
                className={cn(
                  "group/buy relative cursor-pointer overflow-hidden rounded-full transition-all duration-300 active:scale-95 hover:-translate-y-0.5 hover:border-primary hover:text-primary-foreground hover:shadow-md",
                  added &&
                    "border-primary bg-primary text-primary-foreground hover:bg-primary",
                )}
                disabled={product.stock <= 0}
                onClick={onAdd}
                aria-label={`Add ${product.name} to cart`}
              >
                {/* hover par neeche se rang bharta hai */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 origin-bottom scale-y-0 rounded-full bg-primary transition-transform duration-300 ease-out group-hover/buy:scale-y-100"
                />
                <span className="relative flex items-center gap-1.5">
                  {added ? (
                    <Check />
                  ) : (
                    <ShoppingBag className="transition-transform duration-300 group-hover/buy:-rotate-12 group-hover/buy:scale-110" />
                  )}
                  {added ? (
                    "Added"
                  ) : (
                    <>
                      <span className="sm:hidden">Add</span>
                      <span className="hidden sm:inline">Add to cart</span>
                    </>
                  )}
                  {!added && (
                    <ArrowRight className="-ml-1 w-0 opacity-0 transition-all duration-300 group-hover/buy:ml-0 group-hover/buy:w-4 group-hover/buy:opacity-100" />
                  )}
                </span>
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
      {quick && (
        <QuickView product={product} open={quick} onOpenChange={setQuick} />
      )}
    </article>
  );
}
