"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Tag } from "lucide-react";
import { PriceTag } from "@/components/product/price-tag";
import {
  useBrands,
  useCatalogProducts,
  useCategories,
} from "@/providers/catalog-provider";
import { ProductPhoto } from "@/components/product/product-photo";
import { selectFeatured } from "@/services/catalog";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
// Menu har baar khulne par columns ek ke baad ek halka sa andar aate hain (reduced motion par band).
const ENTER =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-300";
const stagger = (i) => ({
  animationDelay: `${i * 60}ms`,
  animationFillMode: "backwards",
});

function Heading({ children }) {
  return (
    <h3 className="mb-3 text-xs font-bold tracking-widest text-muted-foreground uppercase">
      {children}
    </h3>
  );
}

export function MegaMenu({ onNavigate }) {
  const base = useBase();
  const categories = useCategories();
  const brands = useBrands();
  const spotlight = selectFeatured(useCatalogProducts())[0];
  const to = (href) => withBase(base, href);

  return (
    // max-h + scroll: bahut saari categories/brands hon to bhi menu screen se bahar na nikle.
    <div className="grid max-h-[calc(100dvh-7rem)] gap-8 overflow-y-auto overscroll-contain py-8 lg:grid-cols-[1fr_1fr_1.1fr]">
      {/* Categories */}
      <div className={ENTER} style={stagger(0)}>
        <Heading>Categories</Heading>
        <ul className="space-y-1">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={to(`/categories/${c.slug}`)}
                onClick={onNavigate}
                className={cn(
                  "group/row flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted focus-visible:bg-muted",
                  FOCUS,
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{c.name}</span>
                  {c.text && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {c.text}
                    </span>
                  )}
                </span>
                <ArrowRight
                  className="size-4 -translate-x-1 text-primary opacity-0 transition-all duration-200 group-hover/row:translate-x-0 group-hover/row:opacity-100 group-focus-visible/row:translate-x-0 group-focus-visible/row:opacity-100 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Brands */}
      <div className={ENTER} style={stagger(1)}>
        <Heading>Brands</Heading>
        <ul className="grid grid-cols-2 gap-1">
          {brands.map((b) => (
            <li key={b.slug}>
              <Link
                href={to(`/brands/${b.slug}`)}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-semibold transition-colors hover:bg-muted focus-visible:bg-muted",
                  FOCUS,
                )}
              >
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-lg border bg-background text-xs font-bold text-muted-foreground"
                >
                  {b.name?.[0]?.toUpperCase()}
                </span>
                <span className="truncate">{b.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-2 px-1">
          <Link
            href={to("/shop")}
            onClick={onNavigate}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-primary hover:underline",
              FOCUS,
            )}
          >
            Browse all products{" "}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href={to("/deals")}
            onClick={onNavigate}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50 hover:text-primary",
              FOCUS,
            )}
          >
            <Tag className="size-3.5" aria-hidden="true" /> Deals
          </Link>
        </div>
      </div>

      {/* Spotlight */}
      {spotlight && (
        <div className={ENTER} style={stagger(2)}>
          <Heading>Spotlight</Heading>
          <Link
            href={to(`/product/${spotlight.slug}`)}
            onClick={onNavigate}
            className={cn(
              "group grid grid-cols-[120px_1fr] items-center gap-4 rounded-3xl border bg-muted/40 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0",
              FOCUS,
            )}
          >
            <div className="overflow-hidden rounded-xl">
              <div className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                <ProductPhoto
                  product={spotlight}
                  label={spotlight.name}
                  className="rounded-xl"
                />
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-widest text-accent uppercase">
                Featured
              </p>
              <p className="mt-1 line-clamp-2 font-heading text-lg font-bold group-hover:text-primary">
                {spotlight.name}
              </p>
              <PriceTag price={spotlight.price} className="mt-1" />
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                View details
                <ArrowUpRight
                  className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </span>
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
