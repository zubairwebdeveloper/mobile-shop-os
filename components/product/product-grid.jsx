"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PackageSearch, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";

// onReset (optional): khali nateeje par "Clear filters" button dikhata hai.
export function ProductGrid({
  products,
  className,
  columns = "lg:grid-cols-3 xl:grid-cols-4",
  onReset,
}) {
  const reduce = useReducedMotion();

  if (!products.length) {
    return (
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative grid place-items-center overflow-hidden rounded-2xl border border-dashed py-20 text-center"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 size-48 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
        />
        <motion.span
          animate={reduce ? undefined : { y: [0, -6, 0] }}
          transition={
            reduce
              ? undefined
              : { duration: 3, repeat: Infinity, ease: "easeInOut" }
          }
          className="relative grid size-16 place-items-center rounded-2xl bg-muted text-muted-foreground"
        >
          <PackageSearch className="size-9" />
        </motion.span>
        <p className="relative mt-4 font-heading text-lg font-bold">
          No products found
        </p>
        <p className="relative mt-1 text-sm text-muted-foreground">
          Try changing or clearing your filters.
        </p>
        {onReset && (
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            className="group/rs relative mt-5"
          >
            <RotateCcw className="transition-transform duration-500 group-hover/rs:-rotate-180" />{" "}
            Clear filters
          </Button>
        )}
      </motion.div>
    );
  }
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:gap-5", columns, className)}>
      <AnimatePresence initial={false} mode="popLayout">
        {products.map((p, i) => (
          <motion.div
            key={p.id}
            layout={reduce ? false : "position"}
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -60px 0px" }}
            exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
            transition={{
              duration: 0.4,
              delay: Math.min(i % 8, 7) * 0.04,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="h-full"
          >
            <ProductCard product={p} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
