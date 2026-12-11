"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Flame, Wallet } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { Button } from "@/components/ui/button";
import { useCatalogProducts } from "@/providers/catalog-provider";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { formatPrice } from "@/lib/utils/format";
import { resetFilters, setPrice } from "@/store/slices/filters-slice";

const round = (n) => Math.max(1000, Math.round(n / 5000) * 5000);

// Real catalog ki qeematon se budget bands (koi fake range nahi). 4 se kam products hon to section nahi dikhta.
function buildBands(products) {
  const prices = products
    .filter((p) => p.price > 0)
    .map((p) => p.price)
    .sort((a, b) => a - b);
  if (prices.length < 4) return [];
  const at = (q) =>
    round(prices[Math.min(prices.length - 1, Math.floor(prices.length * q))]);
  const cuts = [...new Set([at(0.25), at(0.5), at(0.75)])];
  const edges = [0, ...cuts, Infinity];
  const bands = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const [lo, hi] = [edges[i], edges[i + 1]];
    const inBand = prices.filter((p) => p >= lo && p < hi);
    const count = inBand.length;
    if (!count) continue;
    bands.push({
      lo,
      hi,
      count,
      from: inBand[0], // cheapest real price in this band
      share: count / prices.length,
      label:
        hi === Infinity
          ? `Above ${formatPrice(lo)}`
          : lo === 0
            ? `Under ${formatPrice(hi)}`
            : `${formatPrice(lo)} – ${formatPrice(hi)}`,
    });
  }
  return bands;
}

/* ───────────────────── 3D tilt band card ───────────────────── */

function BandCard({ b, popular, onPick, reduce }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 240, damping: 20 });
  const sy = useSpring(y, { stiffness: 240, damping: 20 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-8, 8]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(220px circle at ${gx}% ${gy}%, rgb(255 255 255 / 0.22), transparent 60%)`;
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
        <button
          type="button"
          onClick={() => onPick(b)}
          className="group/b relative flex h-full w-full flex-col items-start overflow-hidden rounded-2xl border bg-card p-4 text-left transition-[border-color,box-shadow] duration-200 hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:p-5"
        >
          {popular && (
            <span
              className="mb-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary"
              style={reduce ? undefined : { transform: "translateZ(22px)" }}
            >
              <Flame className="size-3" aria-hidden="true" /> Most popular
            </span>
          )}
          <span
            className="relative font-heading text-[15px] font-extrabold sm:text-lg"
            style={reduce ? undefined : { transform: "translateZ(26px)" }}
          >
            {b.label}
            <span
              aria-hidden="true"
              className="absolute -bottom-1 left-0 h-0.5 w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover/b:scale-x-100"
            />
          </span>
          <span
            className="mt-2 text-sm text-muted-foreground"
            style={reduce ? undefined : { transform: "translateZ(14px)" }}
          >
            {b.count} product{b.count === 1 ? "" : "s"} · from{" "}
            {formatPrice(b.from)}
          </span>

          {/* share of the catalog in this band */}
          <span
            className="mt-3 block h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={`${Math.round(b.share * 100)}% of the catalog`}
          >
            <motion.span
              className="block h-full rounded-full bg-primary"
              initial={reduce ? false : { width: 0 }}
              whileInView={{
                width: `${Math.max(6, Math.round(b.share * 100))}%`,
              }}
              viewport={{ once: true }}
              transition={{ duration: reduce ? 0 : 0.9, ease: "easeOut" }}
              style={
                reduce
                  ? { width: `${Math.max(6, Math.round(b.share * 100))}%` }
                  : undefined
              }
            />
          </span>

          <ArrowRight
            aria-hidden="true"
            className="mt-4 size-4 text-primary transition-transform duration-200 group-hover/b:translate-x-1.5"
          />
        </button>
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

export function BudgetShop() {
  const products = useCatalogProducts();
  const router = useRouter();
  const dispatch = useDispatch();
  const base = useBase();
  const reduce = useReducedMotion();
  const [custom, setCustom] = useState("");
  const bands = useMemo(() => buildBands(products), [products]);
  if (bands.length < 2) return null;
  const top = Math.max(...products.map((p) => p.price || 0));
  const popularLo = bands.reduce(
    (best, b) => (b.count > best.count ? b : best),
    bands[0],
  ).lo;

  function pick(b) {
    dispatch(resetFilters());
    dispatch(setPrice([b.lo, b.hi === Infinity ? Math.max(top, b.lo) : b.hi]));
    router.push(withBase(base, "/shop"));
  }

  function pickCustom(e) {
    e.preventDefault();
    const n = Number(custom);
    if (!n || n <= 0) return;
    dispatch(resetFilters());
    dispatch(setPrice([0, n]));
    router.push(withBase(base, "/shop"));
  }

  return (
    <section
      aria-labelledby="budget-heading"
      className="container-page mt-16 sm:mt-20"
    >
      <Reveal>
        <h2
          id="budget-heading"
          className="text-2xl font-extrabold tracking-tight sm:text-3xl"
        >
          Shop by budget
        </h2>
        <p className="mt-1.5 text-muted-foreground">
          Ranges are built from what is in stock right now.
        </p>
      </Reveal>

      <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {bands.map((b, i) => (
          <li key={b.lo}>
            <Reveal delay={i * 0.06} y={14} className="h-full">
              <BandCard
                b={b}
                popular={b.lo === popularLo}
                onPick={pick}
                reduce={reduce}
              />
            </Reveal>
          </li>
        ))}
      </ul>

      {/* custom budget */}
      <Reveal delay={0.1} y={12}>
        <form
          onSubmit={pickCustom}
          className="mt-4 flex flex-col gap-3 rounded-2xl border bg-card/60 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <label
            htmlFor="custom-budget"
            className="flex items-center gap-2 text-sm font-semibold"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <Wallet className="size-4" aria-hidden="true" />
            </span>
            Have a different budget?
          </label>
          <div className="flex items-center gap-2">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                Rs.
              </span>
              <input
                id="custom-budget"
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 80000"
                value={custom}
                onChange={(e) =>
                  setCustom(e.target.value.replace(/\D/g, "").slice(0, 7))
                }
                className="h-10 w-40 rounded-lg border border-input bg-background pr-3 pl-10 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <motion.span
              className="inline-flex"
              whileHover={
                reduce || !custom ? undefined : { y: -2, scale: 1.04 }
              }
              whileTap={reduce || !custom ? undefined : { scale: 0.94 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
            >
              <Button
                type="submit"
                disabled={!Number(custom)}
                className="group/btn relative overflow-hidden shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/25"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-[400%]"
                />
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  Show phones{" "}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </Button>
            </motion.span>
          </div>
        </form>
      </Reveal>
    </section>
  );
}
