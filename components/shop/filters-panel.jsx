"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  resetFilters,
  setInStockOnly,
  setPrice,
  toggleFilter,
} from "@/store/slices/filters-slice";
import {
  CONDITION_FILTERS,
  MAX_PRICE,
  RAM_FILTERS,
  STORAGE_FILTERS,
} from "@/lib/constants/catalog";
import { formatPrice, formatStorage } from "@/lib/utils/format";
import { useBrands, useCategories } from "@/providers/catalog-provider";
import { cn } from "@/lib/utils";

const LIMIT = 8; // itne options pehle dikhte hain, baqi "Show more" se
const PRICE_PRESETS = [
  [0, 50000],
  [50000, 100000],
  [100000, 200000],
].filter(([, hi]) => hi <= MAX_PRICE);

/* ───────────────────── collapsible group shell ───────────────────── */

function Group({ title, count = 0, open, onToggle, reduce, children }) {
  const uid = useId();
  return (
    <section>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={uid}
        className="group/g flex w-full items-center justify-between gap-2 rounded-lg py-1 text-left font-heading text-sm font-bold transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        <span className="flex items-center gap-2">
          {title}
          {count > 0 && (
            <motion.span
              key={count}
              initial={reduce ? false : { scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground"
            >
              {count}
            </motion.span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "size-4 text-muted-foreground transition-transform duration-300",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={uid}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25 }}
            className="overflow-hidden"
          >
            <div className="pt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ───────────────────── checkbox list (search + show more) ───────────────────── */

function CheckGroup({
  title,
  name,
  options,
  selected,
  onToggle,
  searchable = false,
}) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle
      ? options.filter((o) => String(o.label).toLowerCase().includes(needle))
      : options;
  }, [options, q]);
  const list = q || all ? shown : shown.slice(0, LIMIT);

  return (
    <fieldset className="space-y-2">
      <legend className="sr-only">{title}</legend>
      {searchable && options.length > LIMIT && (
        <div className="relative mb-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}…`}
            aria-label={`Search ${title.toLowerCase()}`}
            className="h-8 w-full rounded-lg border border-input bg-background pr-2 pl-8 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      )}
      <div className="space-y-0.5">
        {list.map((o) => {
          const id = `${name}-${o.value}`;
          const on = selected.includes(o.value);
          return (
            <div
              key={id}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-all duration-200 hover:translate-x-0.5 hover:bg-muted",
                on && "bg-primary/10",
              )}
            >
              <Checkbox
                id={id}
                checked={on}
                onCheckedChange={() => onToggle(o.value)}
              />
              <Label
                htmlFor={id}
                className={cn(
                  "flex-1 cursor-pointer font-normal",
                  on && "font-semibold",
                )}
              >
                {o.label}
              </Label>
            </div>
          );
        })}
        {list.length === 0 && (
          <p className="px-2 py-1 text-xs text-muted-foreground">No match.</p>
        )}
      </div>
      {!q && shown.length > LIMIT && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="px-2 text-xs font-semibold text-primary hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none"
        >
          {all ? "Show less" : `Show all ${shown.length}`}
        </button>
      )}
    </fieldset>
  );
}

/* ───────────────────── price: slider + inputs + presets ───────────────────── */

function PriceBlock({ value, onCommit, reduce }) {
  const [lo, setLo] = useState(String(value[0]));
  const [hi, setHi] = useState(String(value[1]));
  useEffect(() => {
    setLo(String(value[0]));
    setHi(String(value[1]));
  }, [value[0], value[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  function commit() {
    const clamp = (n) => Math.min(MAX_PRICE, Math.max(0, n));
    let a = clamp(Number(lo) || 0);
    let b = clamp(Number(hi) || MAX_PRICE);
    if (a > b) [a, b] = [b, a];
    onCommit([a, b]);
  }
  const onKey = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    }
  };
  const box =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="space-y-4">
      <Slider
        min={0}
        max={MAX_PRICE}
        step={5000}
        value={value}
        onValueChange={onCommit}
      />
      <div className="flex items-center gap-2">
        <label className="flex-1">
          <span className="sr-only">Minimum price</span>
          <input
            inputMode="numeric"
            value={lo}
            onChange={(e) => setLo(e.target.value.replace(/\D/g, ""))}
            onBlur={commit}
            onKeyDown={onKey}
            className={box}
            aria-label="Minimum price"
          />
        </label>
        <span className="text-muted-foreground" aria-hidden="true">
          –
        </span>
        <label className="flex-1">
          <span className="sr-only">Maximum price</span>
          <input
            inputMode="numeric"
            value={hi}
            onChange={(e) => setHi(e.target.value.replace(/\D/g, ""))}
            onBlur={commit}
            onKeyDown={onKey}
            className={box}
            aria-label="Maximum price"
          />
        </label>
      </div>
      <div className="flex justify-between text-xs font-semibold text-muted-foreground">
        <span>{formatPrice(value[0])}</span>
        <span>{formatPrice(value[1])}</span>
      </div>
      {PRICE_PRESETS.length > 0 && (
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Quick price ranges"
        >
          {PRICE_PRESETS.map(([a, b]) => {
            const on = value[0] === a && value[1] === b;
            return (
              <motion.button
                key={`${a}-${b}`}
                type="button"
                onClick={() => onCommit([a, b])}
                aria-pressed={on}
                whileHover={reduce ? undefined : { y: -2 }}
                whileTap={reduce ? undefined : { scale: 0.94 }}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  on
                    ? "border-primary bg-primary/10 text-primary"
                    : "hover:border-primary/40",
                )}
              >
                {a === 0
                  ? `Under ${formatPrice(b)}`
                  : `${formatPrice(a)} – ${formatPrice(b)}`}
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────── panel ─────────────────────────────── */

export function FiltersPanel() {
  const categories = useCategories();
  const brands = useBrands();
  const dispatch = useDispatch();
  const reduce = useReducedMotion();
  const f = useSelector((state) => state.filters);
  const toggle = (key) => (value) => dispatch(toggleFilter({ key, value }));
  const [open, setOpen] = useState({
    cat: true,
    brand: true,
    price: true,
    ram: true,
    storage: true,
    cond: true,
  });
  const flip = (k) => setOpen((o) => ({ ...o, [k]: !o[k] }));

  const priceOn = f.price[0] !== 0 || f.price[1] !== MAX_PRICE;

  // Active filters as removable chips.
  const chips = useMemo(() => {
    const list = [];
    for (const v of f.categories)
      list.push({
        id: `c-${v}`,
        label: categories.find((c) => c.slug === v)?.name ?? v,
        remove: () => dispatch(toggleFilter({ key: "categories", value: v })),
      });
    for (const v of f.brands)
      list.push({
        id: `b-${v}`,
        label: brands.find((b) => b.slug === v)?.name ?? v,
        remove: () => dispatch(toggleFilter({ key: "brands", value: v })),
      });
    for (const v of f.rams)
      list.push({
        id: `r-${v}`,
        label: `${v}GB RAM`,
        remove: () => dispatch(toggleFilter({ key: "rams", value: v })),
      });
    for (const v of f.storages)
      list.push({
        id: `s-${v}`,
        label: formatStorage(v),
        remove: () => dispatch(toggleFilter({ key: "storages", value: v })),
      });
    for (const v of f.conditions)
      list.push({
        id: `n-${v}`,
        label: v,
        remove: () => dispatch(toggleFilter({ key: "conditions", value: v })),
      });
    if (priceOn)
      list.push({
        id: "price",
        label: `${formatPrice(f.price[0])} – ${formatPrice(f.price[1])}`,
        remove: () => dispatch(setPrice([0, MAX_PRICE])),
      });
    if (f.inStockOnly)
      list.push({
        id: "stock",
        label: "In stock",
        remove: () => dispatch(setInStockOnly(false)),
      });
    return list;
  }, [f, priceOn, categories, brands, dispatch]);

  return (
    <div className="space-y-5 ">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold">
          <SlidersHorizontal
            className="size-4 text-primary"
            aria-hidden="true"
          />
          Filters
          {chips.length > 0 && (
            <span
              className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground"
              aria-label={`${chips.length} active filters`}
            >
              {chips.length}
            </span>
          )}
        </h2>
        <motion.span
          className="inline-flex"
          whileHover={reduce || chips.length === 0 ? undefined : { y: -2 }}
          whileTap={reduce || chips.length === 0 ? undefined : { scale: 0.94 }}
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dispatch(resetFilters())}
            disabled={chips.length === 0}
            className="group/r relative overflow-hidden"
          >
            <RotateCcw
              className="size-3.5 transition-transform duration-500 group-hover/r:-rotate-180"
              aria-hidden="true"
            />
            Reset all
          </Button>
        </motion.span>
      </div>

      {/* active filter chips */}
      {chips.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Active filters">
          <AnimatePresence initial={false}>
            {chips.map((c) => (
              <motion.li
                key={c.id}
                layout={reduce ? false : "position"}
                initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.18 }}
              >
                <button
                  type="button"
                  onClick={c.remove}
                  aria-label={`Remove filter ${c.label}`}
                  className="group/c inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 py-1 pr-1.5 pl-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none"
                >
                  {c.label}
                  <X
                    className="size-3 transition-transform group-hover/c:rotate-90"
                    aria-hidden="true"
                  />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Group
        title="Category"
        count={f.categories.length}
        open={open.cat}
        onToggle={() => flip("cat")}
        reduce={reduce}
      >
        <CheckGroup
          title="Category"
          name="cat"
          options={categories.map((c) => ({ value: c.slug, label: c.name }))}
          selected={f.categories}
          onToggle={toggle("categories")}
        />
      </Group>
      <Separator />
      <Group
        title="Brand"
        count={f.brands.length}
        open={open.brand}
        onToggle={() => flip("brand")}
        reduce={reduce}
      >
        <CheckGroup
          title="Brand"
          name="brand"
          searchable
          options={brands.map((b) => ({ value: b.slug, label: b.name }))}
          selected={f.brands}
          onToggle={toggle("brands")}
        />
      </Group>
      <Separator />

      <Group
        title="Price range"
        count={priceOn ? 1 : 0}
        open={open.price}
        onToggle={() => flip("price")}
        reduce={reduce}
      >
        <PriceBlock
          value={f.price}
          onCommit={(v) => dispatch(setPrice(v))}
          reduce={reduce}
        />
      </Group>
      <Separator />

      <Group
        title="RAM"
        count={f.rams.length}
        open={open.ram}
        onToggle={() => flip("ram")}
        reduce={reduce}
      >
        <CheckGroup
          title="RAM"
          name="ram"
          options={RAM_FILTERS.map((v) => ({ value: v, label: `${v}GB` }))}
          selected={f.rams}
          onToggle={toggle("rams")}
        />
      </Group>
      <Separator />
      <Group
        title="Storage"
        count={f.storages.length}
        open={open.storage}
        onToggle={() => flip("storage")}
        reduce={reduce}
      >
        <CheckGroup
          title="Storage"
          name="storage"
          options={STORAGE_FILTERS.map((v) => ({
            value: v,
            label: formatStorage(v),
          }))}
          selected={f.storages}
          onToggle={toggle("storages")}
        />
      </Group>
      <Separator />
      <Group
        title="Condition"
        count={f.conditions.length}
        open={open.cond}
        onToggle={() => flip("cond")}
        reduce={reduce}
      >
        <CheckGroup
          title="Condition"
          name="cond"
          options={CONDITION_FILTERS.map((v) => ({ value: v, label: v }))}
          selected={f.conditions}
          onToggle={toggle("conditions")}
        />
      </Group>
      <Separator />

      <div
        className={cn(
          "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors",
          f.inStockOnly
            ? "border-primary/40 bg-primary/5"
            : "hover:bg-muted/50",
        )}
      >
        <Label htmlFor="in-stock" className="flex-1 cursor-pointer">
          In stock only
        </Label>
        <Switch
          id="in-stock"
          checked={f.inStockOnly}
          onCheckedChange={(v) => dispatch(setInStockOnly(v))}
        />
      </div>
    </div>
  );
}
