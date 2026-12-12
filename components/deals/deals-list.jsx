"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Flame } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { cn } from "@/lib/utils";

const pct = (p) => (p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0);

const LEVELS = [
  { id: 0, label: "All deals" },
  { id: 10, label: "10%+ off" },
  { id: 20, label: "20%+ off" },
  { id: 30, label: "30%+ off" },
];

const SORTS = [
  { id: "save", label: "Biggest saving" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
];

// Deals par minimum discount, sort aur "in stock only". ProductGrid wahi hai, bas list badalti hai.
export function DealsList({ products }) {
  const reduce = useReducedMotion();
  const [level, setLevel] = useState(0);
  const [sort, setSort] = useState("save");
  const [inStock, setInStock] = useState(false);

  const counts = useMemo(() => Object.fromEntries(LEVELS.map((l) => [l.id, products.filter((p) => pct(p) >= l.id).length])), [products]);

  const list = useMemo(() => {
    const f = products.filter((p) => pct(p) >= level && (!inStock || p.stock > 0));
    if (sort === "low") f.sort((a, b) => a.price - b.price);
    else if (sort === "high") f.sort((a, b) => b.price - a.price);
    else f.sort((a, b) => pct(b) - pct(a));
    return f;
  }, [products, level, sort, inStock]);

  const reset = () => { setLevel(0); setSort("save"); setInStock(false); };
  const pill = reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Minimum discount" className="flex flex-wrap gap-1.5">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="tab"
              aria-selected={level === l.id}
              disabled={l.id > 0 && !counts[l.id]}
              onClick={() => setLevel(l.id)}
              className={cn(
                "relative rounded-full border px-3 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
                level === l.id ? "border-transparent text-primary-foreground" : "bg-card text-muted-foreground enabled:hover:text-foreground",
              )}
            >
              {level === l.id && <motion.span layoutId="deal-level" className="absolute inset-0 rounded-full bg-primary" transition={pill} />}
              <span className="relative">{l.label} <span className="tabular-nums opacity-70">{counts[l.id]}</span></span>
            </button>
          ))}
        </div>

        <div role="tablist" aria-label="Sort deals" className="flex flex-wrap rounded-xl border bg-muted/40 p-0.5">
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
              {sort === s.id && <motion.span layoutId="deal-sort" className="absolute inset-0 rounded-lg bg-background shadow-sm" transition={pill} />}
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
      </div>

      <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-accent" aria-live="polite">
        <Flame className="size-4 motion-safe:animate-pulse" aria-hidden="true" /> {list.length} discounted product{list.length === 1 ? "" : "s"}
      </p>

      <ProductGrid products={list} onReset={reset} />
    </div>
  );
}
