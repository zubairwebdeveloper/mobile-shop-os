"use client";

import Link from "next/link";
import { PriceTag } from "@/components/product/price-tag";
import { ProductPhoto } from "@/components/product/product-photo";
import { useCatalogProducts } from "@/providers/catalog-provider";

// AI sirf product ids deti hai; naam, price aur stock yahan asli catalog se aate hain.
export function ProductMiniList({ ids, reasons = {} }) {
  const catalog = useCatalogProducts();
  const items = ids.map((id) => catalog.find((p) => p.id === id)).filter(Boolean);
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 space-y-2">
      {items.map((p) => (
        <li key={p.id}>
          <Link href={`/product/${p.slug}`} className="flex items-center gap-3 rounded-xl border bg-card p-2 transition-colors hover:bg-muted">
            <ProductPhoto product={p} label={p.name} className="size-14 shrink-0 rounded-lg" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{p.name}</span>
              <PriceTag price={p.price} compareAtPrice={p.compareAtPrice} size="sm" />
              {!p.inStock && <span className="block text-xs text-destructive">Out of stock</span>}
              {reasons[p.id] && <span className="mt-0.5 block text-xs text-muted-foreground">{reasons[p.id]}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export const AI_DISCLAIMER = "AI can make mistakes. Check the price and availability on the product page.";
