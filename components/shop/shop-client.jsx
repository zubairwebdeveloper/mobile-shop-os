"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  Grid2x2,
  Grid3x3,
  PackageSearch,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FiltersPanel } from "@/components/shop/filters-panel";
import { ProductGrid } from "@/components/product/product-grid";
import { SORT_OPTIONS } from "@/lib/constants/catalog";
import { filterProducts } from "@/services/catalog";
import { useCatalogProducts } from "@/providers/catalog-provider";
import { setSearch, setSort } from "@/store/slices/filters-slice";

const SEARCH_DEBOUNCE_MS = 300;

export function ShopClient() {
  const dispatch = useDispatch();
  const params = useSearchParams();
  const q = params.get("q");
  const filters = useSelector((state) => state.filters);
  const prefersReducedMotion = useReducedMotion();

  // Local, instantly-responsive search text. The Redux store only gets
  // updated after a short debounce, so fast typing doesn't re-filter
  // (and re-render the grid) on every keystroke.
  const [localSearch, setLocalSearch] = useState(filters.search ?? "");
  const [density, setDensity] = useState("comfortable"); // "comfortable" | "compact"
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchInputRef = useRef(null);

  // External search (e.g. a ?q= link from elsewhere) wins immediately,
  // for both the store and whatever's sitting in the input.
  useEffect(() => {
    if (q !== null) {
      dispatch(setSearch(q));
      setLocalSearch(q);
    }
  }, [q, dispatch]);

  useEffect(() => {
    const id = setTimeout(() => {
      if (localSearch !== filters.search) dispatch(setSearch(localSearch));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSearch]);

  const catalog = useCatalogProducts();
  const products = useMemo(
    () => filterProducts(catalog, filters),
    [catalog, filters],
  );

  function clearSearch() {
    setLocalSearch("");
    dispatch(setSearch(""));
    searchInputRef.current?.focus();
  }

  const resultsKey = `${filters.search}|${filters.sort}|${JSON.stringify(filters)}`;
  const gridColumns =
    density === "compact" ? "xl:grid-cols-4" : "xl:grid-cols-3";

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[17rem_1fr]">
      <motion.aside
        className="hidden lg:block"
        initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl border bg-card p-5 shadow-soft transition-shadow duration-300 hover:shadow-lg">
          <FiltersPanel />
        </div>
      </motion.aside>

      <div>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search phones, brands..."
              aria-label="Search products"
              className="pl-9 pr-9 transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)]"
            />
            <AnimatePresence>
              {localSearch && (
                <motion.button
                  key="clear"
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* Density toggle — new: switch the grid between 3-up and 4-up at xl */}
          <div className="hidden items-center gap-0.5 rounded-lg border bg-card p-1 sm:inline-flex">
            <button
              type="button"
              onClick={() => setDensity("comfortable")}
              aria-label="Comfortable grid"
              aria-pressed={density === "comfortable"}
              className={`grid size-8 place-items-center rounded-md transition-colors ${
                density === "comfortable"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Grid2x2 className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setDensity("compact")}
              aria-label="Compact grid"
              aria-pressed={density === "compact"}
              className={`grid size-8 place-items-center rounded-md transition-colors ${
                density === "compact"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Grid3x3 className="size-4" />
            </button>
          </div>

          <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
            <SheetTrigger className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 lg:hidden">
              <SlidersHorizontal
                className={`size-4 transition-transform duration-300 ${filtersOpen ? "rotate-90" : ""}`}
              />
              Filters
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader className="sr-only">
                <SheetTitle>Filters</SheetTitle>
                <SheetDescription>Filter the product list</SheetDescription>
              </SheetHeader>
              <div className="overflow-y-auto p-5 pt-10">
                <FiltersPanel />
              </div>
            </SheetContent>
          </Sheet>

          <div className="w-full sm:w-56">
            <Select
              value={filters.sort}
              onValueChange={(v) => dispatch(setSort(v))}
            >
              <SelectTrigger
                aria-label="Sort products"
                className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div
          className="mb-5 flex items-center justify-between"
          aria-live="polite"
        >
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={products.length}
                initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.2 }}
                className="inline-block font-semibold text-foreground"
              >
                {products.length}
              </motion.span>
            </AnimatePresence>{" "}
            product{products.length === 1 ? "" : "s"}
          </p>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {products.length === 0 ? (
            <motion.div
              key="empty"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-20 text-center"
            >
              <PackageSearch className="size-10 text-muted-foreground" />
              <p className="font-semibold">No products match these filters</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Try a different search term or clearing a filter.
              </p>
              {filters.search && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearSearch}
                  className="mt-1"
                >
                  Clear search
                </Button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={resultsKey}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
            >
              <ProductGrid products={products} columns={gridColumns} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
