"use client";

import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Heart } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { useCatalogProducts } from "@/providers/catalog-provider";
import { useHydrated } from "@/hooks/use-hydrated";

const SORTS = {
  recent: {
    label: "Recently added",
    sort: (products, ids) =>
      [...products].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)),
  },
  "name-asc": {
    label: "Name: A to Z",
    sort: (products) =>
      [...products].sort((a, b) => a.name.localeCompare(b.name)),
  },
  "price-asc": {
    label: "Price: low to high",
    sort: (products) => [...products].sort((a, b) => a.price - b.price),
  },
};

export function WishlistClient() {
  const { ids, hydrated: storeReady } = useSelector((state) => state.wishlist);
  const hydrated = useHydrated() && storeReady;
  const catalog = useCatalogProducts();
  const reduceMotion = useReducedMotion();
  const [sortKey, setSortKey] = useState("recent");

  const products = useMemo(() => {
    if (!hydrated) return [];
    const matched = catalog.filter((p) => ids.includes(p.id));
    return SORTS[sortKey].sort(matched, ids);
  }, [hydrated, catalog, ids, sortKey]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {!hydrated ? (
        <motion.div
          key="loading"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          role="status"
          aria-label="Loading wishlist"
        >
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </motion.div>
      ) : products.length === 0 ? (
        <motion.div
          key="empty"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart on any product to save it here for later."
            href="/shop"
            actionLabel="Discover products"
          />
        </motion.div>
      ) : (
        <motion.div
          key="list"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={products.length}
                  initial={reduceMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                  className="inline-block font-semibold text-foreground"
                >
                  {products.length}
                </motion.span>
              </AnimatePresence>{" "}
              saved item{products.length === 1 ? "" : "s"}
            </p>

            <div className="w-full sm:w-52">
              <Select value={sortKey} onValueChange={setSortKey}>
                <SelectTrigger
                  aria-label="Sort wishlist"
                  className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SORTS).map(([key, { label }]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={sortKey}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <ProductGrid products={products} columns="lg:grid-cols-4" />
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
