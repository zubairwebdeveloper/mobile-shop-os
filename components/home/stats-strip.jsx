"use client";

import { LayoutGrid, MessageSquareText, Smartphone, Tag } from "lucide-react";
import { CountUp } from "@/components/animations/count-up";
import { Reveal } from "@/components/animations/reveal";
import {
  useBrands,
  useCatalogProducts,
  useCategories,
} from "@/providers/catalog-provider";

// Tailwind needs full class names, so the column count is mapped, not interpolated.
const SM_COLS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
};

// Sirf asli ginti: shop ke apne products/brands/categories/reviews. 0 wali cheez nahi dikhti.
export function StatsStrip() {
  const products = useCatalogProducts();
  const brands = useBrands();
  const categories = useCategories();
  const stats = [
    {
      label: "Products in store",
      value: products.filter((p) => p.stock > 0).length,
      icon: Smartphone,
      plus: true,
    },
    { label: "Brands", value: brands.length, icon: Tag, plus: false },
    {
      label: "Categories",
      value: categories.length,
      icon: LayoutGrid,
      plus: false,
    },
    {
      label: "Customer reviews",
      value: products.reduce((n, p) => n + (p.reviewCount || 0), 0),
      icon: MessageSquareText,
      plus: true,
    },
  ].filter((s) => s.value > 0);
  if (stats.length < 2) return null;

  const oddOnMobile = stats.length % 2 === 1;

  return (
    <section
      aria-label="Store at a glance"
      className="container-page mt-8 sm:mt-12"
    >
      <Reveal y={12}>
        {/* gap-px over a border-colored background draws the dividers, so any count of cells stays clean */}
        <dl
          className={`grid grid-cols-2 gap-px overflow-hidden rounded-3xl border bg-border shadow-sm ${SM_COLS[stats.length]}`}
        >
          {stats.map((s, i) => {
            const Icon = s.icon;
            const spanLastOnMobile = oddOnMobile && i === stats.length - 1;
            return (
              <div
                key={s.label}
                className={`group flex flex-col items-center bg-card px-4 py-6 text-center transition-colors duration-300 hover:bg-muted/40 sm:py-8 ${
                  spanLastOnMobile ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <Icon
                  className="mb-3 size-5 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:text-primary motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                  aria-hidden
                />
                <dd className="order-1 font-display text-3xl font-bold tracking-tight tabular-nums text-primary sm:text-4xl">
                  <CountUp value={s.value} />
                  {s.plus && <span aria-hidden="true">+</span>}
                </dd>
                <dt className="order-2 mt-1 text-xs text-muted-foreground sm:text-sm">
                  {s.label}
                </dt>
              </div>
            );
          })}
        </dl>
      </Reveal>
    </section>
  );
}
