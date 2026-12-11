"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowUpRight,
  BatteryCharging,
  Camera,
  Flame,
  Gamepad2,
  Headphones,
  Laptop,
  Package,
  Smartphone,
  Tablet,
  Watch,
  Zap,
} from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import {
  useCatalogProducts,
  useCategories,
} from "@/providers/catalog-provider";
import { formatPrice } from "@/lib/utils/format";

const ICONS = {
  smartphone: Smartphone,
  tablet: Tablet,
  watch: Watch,
  headphones: Headphones,
  zap: Zap,
  battery: BatteryCharging,
  package: Package,
  laptop: Laptop,
  camera: Camera,
  gamepad: Gamepad2,
};
const LEGACY = {
  smartphones: "smartphone",
  tablets: "tablet",
  smartwatches: "watch",
  audio: "headphones",
  chargers: "zap",
  "power-banks": "battery",
};

/* ───────────────────── 3D tilt category tile ───────────────────── */

function CategoryTile({ cat, Icon, count, from, max, popular, reduce }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 240, damping: 20 });
  const sy = useSpring(y, { stiffness: 240, damping: 20 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-8, 8]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(240px circle at ${gx}% ${gy}%, rgb(255 255 255 / 0.2), transparent 60%)`;
  const [hovered, setHovered] = useState(false);

  function onMove(e) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  }
  function reset() {
    x.set(0);
    y.set(0);
    setHovered(false);
  }

  const pct =
    max > 0 ? Math.max(count ? 8 : 0, Math.round((count / max) * 100)) : 0;

  return (
    <div
      className="h-full"
      style={{ perspective: 900 }}
      onPointerMove={onMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={reset}
    >
      <motion.div
        style={
          reduce
            ? undefined
            : { rotateX, rotateY, transformStyle: "preserve-3d" }
        }
        animate={reduce ? undefined : { scale: hovered ? 1.04 : 1 }}
        whileTap={reduce ? undefined : { scale: 0.97 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="relative h-full will-change-transform"
      >
        <Link
          href={`/categories/${cat.slug}`}
          className="group relative flex h-full items-center gap-3 overflow-hidden rounded-2xl border bg-card p-4 transition-[border-color,box-shadow] duration-300 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:gap-4 sm:p-5"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-primary/0 blur-2xl transition-colors duration-500 group-hover:bg-primary/20"
          />
          <span
            className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110 sm:size-12"
            style={reduce ? undefined : { transform: "translateZ(30px)" }}
          >
            <Icon className="size-5 sm:size-6" />
          </span>
          <span
            className="relative min-w-0 flex-1"
            style={reduce ? undefined : { transform: "translateZ(16px)" }}
          >
            <span className="flex items-center gap-1.5">
              <span className="block truncate font-heading text-[15px] font-bold sm:text-base">
                {cat.name}
              </span>
              {popular && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                  <Flame className="size-3" aria-hidden="true" />
                  Top
                </span>
              )}
            </span>
            <span className="block text-xs text-muted-foreground">
              {count} {count === 1 ? "product" : "products"}
              {from != null && ` · from ${formatPrice(from)}`}
            </span>
            {count > 0 && (
              <span
                className="mt-2 block h-1 w-full overflow-hidden rounded-full bg-muted"
                aria-hidden="true"
              >
                <motion.span
                  className="block h-full rounded-full bg-primary/70"
                  initial={reduce ? false : { width: 0 }}
                  whileInView={{ width: `${pct}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: reduce ? 0 : 0.9, ease: "easeOut" }}
                  style={reduce ? { width: `${pct}%` } : undefined}
                />
              </span>
            )}
          </span>
          <ArrowUpRight
            aria-hidden="true"
            className="relative hidden size-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary sm:block"
          />
        </Link>
        {!reduce && (
          <motion.span
            aria-hidden="true"
            style={{ background: glare, opacity: hovered ? 1 : 0 }}
            className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          />
        )}
      </motion.div>
    </div>
  );
}

/* ─────────────────────────────── section ─────────────────────────────── */

// Sirf wahi categories jin mein shop ke apne products hain (har shop ki apni list, product count ke saath).
export function CategoryGrid() {
  const categories = useCategories();
  const products = useCatalogProducts();
  const reduce = useReducedMotion();

  // Per-category stats from the real catalog: count and cheapest price.
  const stats = useMemo(() => {
    const m = new Map();
    for (const p of products) {
      const s = m.get(p.category) ?? { count: 0, from: null };
      s.count += 1;
      if (p.price > 0 && (s.from == null || p.price < s.from)) s.from = p.price;
      m.set(p.category, s);
    }
    return m;
  }, [products]);

  if (categories.length === 0) return null;

  const max = Math.max(
    0,
    ...categories.map((c) => stats.get(c.slug)?.count ?? 0),
  );
  const topSlug =
    max > 1
      ? categories.find((c) => (stats.get(c.slug)?.count ?? 0) === max)?.slug
      : null;

  return (
    <section
      className="container-page mt-12 sm:mt-16"
      aria-labelledby="categories-heading"
    >
      <Reveal>
        <h2
          id="categories-heading"
          className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl"
        >
          Shop by category
        </h2>
      </Reveal>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {categories.map((cat, i) => {
          const { slug, icon } = cat;
          const Icon = ICONS[icon] ?? ICONS[LEGACY[slug]] ?? Package;
          const s = stats.get(slug) ?? { count: 0, from: null };
          return (
            <li key={slug}>
              <Reveal delay={(i % 3) * 0.06} y={14} className="h-full">
                <CategoryTile
                  cat={cat}
                  Icon={Icon}
                  count={s.count}
                  from={s.from}
                  max={max}
                  popular={slug === topSlug}
                  reduce={reduce}
                />
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
