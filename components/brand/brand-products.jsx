"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ProductGrid } from "@/components/product/product-grid";
import { cn } from "@/lib/utils";

const SORTS = [
  { id: "default", label: "Featured" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
];

// Brand ke products par sort + "in stock only". ProductGrid wahi hai, bas list badalti hai.
export function BrandProducts({ products }) {
  const reduce = useReducedMotion();
  const [sort, setSort] = useState("default");
  const [inStock, setInStock] = useState(false);

  const list = useMemo(() => {
    const f = inStock ? products.filter((p) => p.stock > 0) : [...products];
    if (sort === "low") f.sort((a, b) => a.price - b.price);
    else if (sort === "high") f.sort((a, b) => b.price - a.price);
    return f;
  }, [products, sort, inStock]);

  const reset = () => { setSort("default"); setInStock(false); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Sort products" className="flex flex-wrap rounded-xl border bg-muted/40 p-0.5">
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={sort === s.id}
              onClick={() => setSort(s.id)}
              className={cn(
                "relative rounded-lg px-3 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                sort === s.id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {sort === s.id && (
                <motion.span layoutId="brand-sort" className="absolute inset-0 rounded-lg bg-background shadow-sm" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span className="relative">{s.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={inStock}
          onClick={() => setInStock((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border bg-card px-3 py-1.5 text-xs font-medium outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className={cn("relative h-4 w-7 rounded-full transition-colors", inStock ? "bg-primary" : "bg-muted-foreground/30")}>
            <span className={cn("absolute top-0.5 size-3 rounded-full bg-white shadow transition-all", inStock ? "left-3.5" : "left-0.5")} />
          </span>
          In stock only
        </button>

        <p className="ml-auto text-sm text-muted-foreground" aria-live="polite">
          {list.length} product{list.length === 1 ? "" : "s"}
        </p>
      </div>

      <ProductGrid products={list} onReset={reset} />
    </div>
  );
}
