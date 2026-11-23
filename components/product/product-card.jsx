"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check, GitCompareArrows, Heart, Plus } from "lucide-react";
import { useSelector } from "react-redux";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductPhoto } from "@/components/product/product-photo";
import { RatingStars } from "@/components/product/rating-stars";
import { PriceTag } from "@/components/product/price-tag";
import { useShoppingActions } from "@/hooks/use-cart-actions";
import { useHydrated } from "@/hooks/use-hydrated";
import { useSite } from "@/providers/tenant-provider";
import { installmentOptions } from "@/lib/payments/installments";
import { specLine } from "@/lib/catalog/spec-line";
import { discountPercent, formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import { getBrandName } from "@/services/catalog";

function stockLabel(stock) {
  if (stock <= 0) return { text: "Out of stock", tone: "text-destructive" };
  if (stock <= 5) return { text: `Only ${stock} left`, tone: "text-amber-600 dark:text-amber-400" };
  return null; // "In stock" har card par likhna shor hai
}

export function ProductCard({ product }) {
  const site = useSite();
  const stock = stockLabel(product.stock);
  const { addToCart, toggleWish, toggleComparison } = useShoppingActions();
  const ready = useHydrated();
  const wishedStored = useSelector((s) => s.wishlist.ids.includes(product.id));
  const slots = useSelector((s) => s.comparison.slots);
  const wished = ready && wishedStored;
  const compared = ready && slots.includes(product.id);
  const canCompare = product.category === "smartphones" || product.shape === "phone";
  const specs = specLine(product);
  const plans = installmentOptions(product.price, site.installments);
  const monthly = plans.length > 0 ? plans[plans.length - 1] : null; // sab se lambi muddat = sab se kam qist
  const off = discountPercent(product.price, product.compareAtPrice);
  const second = product.images?.[1];
  const reduce = useReducedMotion();
  const [added, setAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onAdd = () => {
    addToCart(product);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1400);
  };

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative overflow-hidden rounded-2xl bg-muted/60">
        <Link href={`/product/${product.slug}`} aria-label={product.name} tabIndex={-1}>
          <ProductPhoto product={product} label={product.name} className="bg-transparent p-3 transition-transform duration-500 group-hover:scale-[1.04]" />
          {second && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={second} alt="" aria-hidden="true" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="pointer-events-none absolute inset-0 size-full bg-card object-contain p-3 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          )}
        </Link>
        {off > 0 && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">-{off}%</span>
        )}
        {product.badge && (
          <Badge className="absolute top-2.5 left-2.5" variant={product.condition === "New" ? "default" : "secondary"}>
            {product.badge}
          </Badge>
        )}
        <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
          <Button
            variant="outline"
            size="icon-sm"
            className="rounded-full border-transparent bg-card/90 backdrop-blur"
            aria-label={wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            aria-pressed={wished}
            onClick={() => toggleWish(product, wished)}
          >
            <motion.span key={String(wished)} initial={false} animate={reduce || !wished ? { scale: 1 } : { scale: [1, 1.4, 1] }} transition={{ duration: 0.35 }} className="grid place-items-center">
              <Heart className={cn(wished && "fill-destructive text-destructive")} />
            </motion.span>
          </Button>
          {canCompare && (
            <Button
              variant="outline"
              size="icon-sm"
              className={cn("rounded-full border-transparent bg-card/90 backdrop-blur", compared && "border-primary text-primary")}
              aria-label={compared ? `Remove ${product.name} from comparison` : `Compare ${product.name}`}
              aria-pressed={compared}
              onClick={() => toggleComparison(product, slots)}
            >
              <GitCompareArrows />
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 px-0.5 pt-3">
        <p className="truncate text-xs text-muted-foreground">
          {product.brandName || getBrandName(product.brand)}
          {product.condition !== "New" && <span className="font-medium text-accent"> · {product.condition}</span>}
        </p>
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 font-heading text-[15px] leading-snug font-bold after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:outline-none"
        >
          {product.name}
        </Link>
        {specs && <p className="text-xs text-muted-foreground">{specs}</p>}
        {product.reviewCount > 0 && <RatingStars rating={product.rating} count={product.reviewCount} />}
        <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} />
        {monthly && <p className="text-xs text-muted-foreground">or {formatPrice(monthly.monthly)}/mo for {monthly.months} months</p>}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          {stock ? <span className={cn("text-xs font-semibold", stock.tone)}>{stock.text}</span> : <span />}
          <Button
            size="sm"
            variant="outline"
            className={cn("relative z-10 rounded-full transition-all active:scale-95", added && "border-primary bg-primary text-primary-foreground hover:bg-primary")}
            disabled={product.stock <= 0}
            onClick={onAdd}
            aria-label={`Add ${product.name} to cart`}
          >
            {added ? <Check /> : <Plus />} {added ? "Added" : "Add"}
          </Button>
        </div>
      </div>
    </article>
  );
}
