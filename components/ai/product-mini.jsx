"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { PriceTag } from "@/components/product/price-tag";
import { ProductPhoto } from "@/components/product/product-photo";
import { useCatalogProducts } from "@/providers/catalog-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { useBase } from "@/providers/tenant-provider";

// AI sirf product ids deti hai; naam, price aur stock yahan asli catalog se aate hain.
export function ProductMiniList({ ids, reasons = {} }) {
  const catalog = useCatalogProducts();
  const base = useBase();
  const reduce = useReducedMotion();
  const items = ids
    .map((id) => catalog.find((p) => p.id === id))
    .filter(Boolean);
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 space-y-2">
      {items.map((p, i) => (
        <motion.li
          key={p.id}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: Math.min(i, 5) * 0.06 }}
          className="[perspective:700px]"
        >
          <Link
            href={withBase(base, `/product/${p.slug}`)}
            className="group/mini flex items-center gap-3 rounded-xl border bg-card p-2 transition-all duration-300 [transform-style:preserve-3d] hover:border-primary/40 hover:bg-muted hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:[transform:rotateX(2deg)_translateY(-2px)]"
          >
            <span className="block size-14 shrink-0 overflow-hidden rounded-lg">
              <ProductPhoto
                product={p}
                label={p.name}
                className="size-14 rounded-lg transition-transform duration-500 group-hover/mini:scale-110"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">
                <span className="relative">
                  {p.name}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover/mini:scale-x-100"
                  />
                </span>
              </span>
              <PriceTag
                price={p.price}
                compareAtPrice={p.compareAtPrice}
                size="sm"
              />
              {!p.inStock && (
                <span className="block text-xs text-destructive">
                  Out of stock
                </span>
              )}
              {reasons[p.id] && (
                <span className="mt-0.5 flex items-start gap-1 text-xs text-muted-foreground">
                  <Sparkles
                    aria-hidden="true"
                    className="mt-0.5 size-3 shrink-0 text-primary"
                  />
                  <span>{reasons[p.id]}</span>
                </span>
              )}
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 -translate-x-1 text-primary opacity-0 transition-all duration-300 group-hover/mini:translate-x-0 group-hover/mini:opacity-100"
            />
          </Link>
        </motion.li>
      ))}
    </ul>
  );
}

export const AI_DISCLAIMER =
  "AI can make mistakes. Check the price and availability on the product page.";
