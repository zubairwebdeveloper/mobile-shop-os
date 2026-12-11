"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Magnetic } from "@/components/animations/magnetic";
import { ProductPhoto } from "@/components/product/product-photo";
import { useCatalogProducts } from "@/providers/catalog-provider";
import { useSite } from "@/providers/tenant-provider";
import { installmentOptions } from "@/lib/payments/installments";
import { formatPrice } from "@/lib/utils/format";
import { SITE } from "@/lib/constants/site";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1];
const FALLBACK_LINES = ["Technology.", "Designed to Move You."];
const FALLBACK_TEXT =
  "Discover premium smartphones, unbeatable prices, and the technology that keeps you one step ahead.";
const ROTATE_MS = 6000;
const MAX_FEATURED = 4;

// Ek line ka mask-reveal (reduced motion mein seedha).
function Line({ children, i, reduce }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <motion.span
        className="block"
        initial={reduce ? false : { y: "105%" }}
        animate={reduce ? undefined : { y: 0 }}
        transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/* Floating chip: outer layer follows the pointer (parallax), inner layer plays the entrance. */
function Chip({ className, children, delay, reduce, px, py, depth = 10 }) {
  const x = useTransform(px, [-0.5, 0.5], [-depth, depth]);
  const y = useTransform(py, [-0.5, 0.5], [-depth, depth]);
  return (
    <motion.div
      style={reduce ? undefined : { x, y }}
      className={cn("absolute", className)}
    >
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={reduce ? undefined : { opacity: 1, y: 0 }}
        transition={{ delay: Math.max(delay, 0), duration: 0.6, ease: EASE }}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-card/80 px-3.5 py-2 text-xs font-semibold text-foreground shadow-xl backdrop-blur-md"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

// Asli featured product ka stage: pointer par 3D tilt + chips parallax, scroll par halka parallax. Reduced motion mein sab band.
function Stage({ product, reduce, first }) {
  const site = useSite();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spx = useSpring(px, { stiffness: 90, damping: 16 });
  const spy = useSpring(py, { stiffness: 90, damping: 16 });
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [7, -7]), {
    stiffness: 120,
    damping: 18,
  });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-9, 9]), {
    stiffness: 120,
    damping: 18,
  });
  const glowX = useTransform(spx, [-0.5, 0.5], [-26, 26]);
  const glowY = useTransform(spy, [-0.5, 0.5], [-26, 26]);
  const plan = installmentOptions(product.price, site.installments).at(-1);
  const d = first ? 0 : -0.6; // later switches: chips come in sooner

  const onMove = (e) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  const low =
    typeof product.stock === "number" &&
    product.stock > 0 &&
    product.stock <= 5;

  return (
    <div
      className="relative mx-auto aspect-[4/5] w-full max-w-md"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {/* atmosphere: slow gold glow (follows the pointer) + thin orbit ring */}
      <motion.div
        style={reduce ? undefined : { x: glowX, y: glowY }}
        aria-hidden="true"
        className="absolute inset-[8%]"
      >
        <div className="size-full rounded-full bg-primary/25 blur-[80px] motion-safe:animate-[gold-pulse_7s_ease-in-out_infinite]" />
      </motion.div>
      <svg
        aria-hidden="true"
        viewBox="0 0 400 400"
        className="absolute inset-0 size-full text-primary/35 motion-safe:animate-[ring-spin_90s_linear_infinite]"
      >
        <circle
          cx="200"
          cy="200"
          r="180"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="2 10"
        />
        <circle
          cx="200"
          cy="200"
          r="140"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.75"
        />
        <circle cx="200" cy="20" r="4" fill="currentColor" />
      </svg>

      <Link
        href={`/product/${product.slug}`}
        aria-label={`View ${product.name}`}
        className="group/ph absolute inset-[14%] block rounded-3xl focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none [perspective:900px]"
      >
        <motion.div
          style={
            reduce
              ? undefined
              : { rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }
          }
          initial={reduce ? false : { opacity: 0, scale: 0.92, y: 30 }}
          animate={reduce ? undefined : { opacity: 1, scale: 1, y: 0 }}
          transition={{
            duration: first ? 1 : 0.7,
            delay: first ? 0.25 : 0,
            ease: EASE,
          }}
          className="size-full"
        >
          <motion.div
            animate={reduce ? undefined : { y: [0, -10, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
            className="size-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)] transition-transform duration-500 motion-safe:group-hover/ph:scale-[1.04]"
          >
            <ProductPhoto
              product={product}
              label={product.name}
              className="size-full bg-transparent"
            />
          </motion.div>
        </motion.div>
      </Link>

      <Chip
        className="top-[10%] left-0 max-w-[60%]"
        delay={0.9 + d}
        reduce={reduce}
        px={spx}
        py={spy}
        depth={14}
      >
        <BadgeCheck className="size-4 shrink-0 text-primary" />{" "}
        <span className="truncate">{product.brandName || product.name}</span>
      </Chip>
      <Chip
        className="top-[22%] right-0"
        delay={1.0 + d}
        reduce={reduce}
        px={spx}
        py={spy}
        depth={18}
      >
        <span className="relative flex size-2" aria-hidden="true">
          {!low && (
            <span className="absolute inline-flex size-full rounded-full bg-emerald-500/60 motion-safe:animate-ping" />
          )}
          <span
            className={cn(
              "relative inline-flex size-2 rounded-full",
              low ? "bg-amber-500" : "bg-emerald-500",
            )}
          />
        </span>
        {low ? `Only ${product.stock} left` : "In stock"}
      </Chip>
      <Chip
        className="right-0 bottom-[16%]"
        delay={1.05 + d}
        reduce={reduce}
        px={spx}
        py={spy}
        depth={22}
      >
        <span className="font-display text-sm font-bold text-primary">
          {formatPrice(product.price)}
        </span>
      </Chip>
      {plan && (
        <Chip
          className="bottom-[4%] left-[6%]"
          delay={1.2 + d}
          reduce={reduce}
          px={spx}
          py={spy}
          depth={12}
        >
          <Wallet className="size-4 text-primary" /> {formatPrice(plan.monthly)}
          /mo
        </Chip>
      )}
    </div>
  );
}

/* Count-up number (real value stays available to screen readers). */
function CountUp({ to, reduce }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduce) {
      setN(to);
      return;
    }
    const c = animate(0, to, {
      duration: 1.4,
      ease: EASE,
      onUpdate: (v) => setN(Math.round(v)),
    });
    return () => c.stop();
  }, [to, reduce]);
  return (
    <>
      <span className="sr-only">{to}</span>
      <span aria-hidden="true" className="tabular-nums">
        {n}
      </span>
    </>
  );
}

const ctrl =
  "grid size-9 place-items-center rounded-full border border-white/15 bg-card/60 text-foreground backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-primary/10 active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none";

export function Hero({ products = [] }) {
  const site = useSite();
  const reduce = useReducedMotion();
  const catalog = useCatalogProducts();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const stageY = useTransform(scrollYProgress, [0, 1], [0, 50]);

  // Featured phones: up to 4 in-stock products you can switch between.
  const featured = useMemo(
    () => products.filter((p) => p.stock > 0).slice(0, MAX_FEATURED),
    [products],
  );
  const [index, setIndex] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [switched, setSwitched] = useState(false);
  const lead = featured.length ? featured[index % featured.length] : null;

  useEffect(() => {
    if (reduce || userPaused || hoverPaused || featured.length < 2) return;
    const t = setInterval(() => {
      setSwitched(true);
      setIndex((i) => (i + 1) % featured.length);
    }, ROTATE_MS);
    return () => clearInterval(t);
  }, [reduce, userPaused, hoverPaused, featured.length]);

  function go(i) {
    setSwitched(true);
    setIndex(((i % featured.length) + featured.length) % featured.length);
  }

  // Live numbers from the real catalog (falls back to the products passed in).
  const pool = catalog.length ? catalog : products;
  const stats = useMemo(() => {
    const prices = pool.filter((p) => p.price > 0).map((p) => p.price);
    const brands = new Set(pool.map((p) => p.brandName).filter(Boolean)).size;
    const list = [];
    if (pool.length)
      list.push({
        key: "models",
        label: "Models",
        node: (r) => <CountUp to={pool.length} reduce={r} />,
      });
    if (brands)
      list.push({
        key: "brands",
        label: "Brands",
        node: (r) => <CountUp to={brands} reduce={r} />,
      });
    if (prices.length)
      list.push({
        key: "from",
        label: "Prices from",
        node: () => <span>{formatPrice(Math.min(...prices))}</span>,
      });
    return list;
  }, [pool]);

  // Shop ne apni tagline/description likhi ho to wohi; warna launch-style default copy.
  const customTagline = site.tagline && site.tagline !== SITE.tagline;
  const customText = site.description && site.description !== SITE.description;
  const lines = customTagline ? [site.tagline] : FALLBACK_LINES;
  const text = customText ? site.description : FALLBACK_TEXT;

  return (
    <section ref={ref} className="relative isolate overflow-hidden">
      {/* background lighting */}
      <motion.div
        aria-hidden="true"
        style={reduce ? undefined : { y: glowY }}
        className="pointer-events-none absolute -top-40 right-[-10%] -z-10 size-[42rem] rounded-full bg-primary/15 blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-[-10%] -z-10 size-[28rem] rounded-full bg-primary/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)] bg-[size:56px_56px]"
      />

      <div
        className={cn(
          "container-page grid items-center gap-10 py-12 sm:py-16 lg:py-24",
          lead && "lg:grid-cols-[1.15fr_1fr]",
        )}
      >
        <div className="max-w-2xl">
          <motion.p
            initial={reduce ? false : { opacity: 0 }}
            animate={reduce ? undefined : { opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-card/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur"
          >
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full rounded-full bg-primary/60 motion-safe:animate-ping" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            {site.name}
          </motion.p>

          <h1 className="font-heading text-[2.6rem] leading-[1.02] font-extrabold tracking-tight text-balance sm:text-6xl lg:text-7xl">
            {lines.map((l, i) => (
              <Line key={l} i={i} reduce={reduce}>
                {l}
              </Line>
            ))}
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.55, ease: EASE }}
            className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            {text}
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease: EASE }}
            className="mt-9 flex flex-wrap gap-3"
          >
            <Magnetic>
              <Link
                href="/shop"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group relative h-12 overflow-hidden rounded-full px-8 text-base shadow-[0_0_40px_-8px] shadow-primary/60 transition-transform active:scale-[0.97]",
                )}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[400%]"
                />
                <span className="relative z-10 inline-flex items-center gap-2">
                  Explore Smartphones{" "}
                  <ArrowRight className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </Magnetic>
            <Magnetic>
              <Link
                href="/#deals"
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "h-12 rounded-full border-white/15 bg-transparent px-8 text-base transition-transform hover:border-primary/60 hover:bg-primary/10 active:scale-[0.97]",
                )}
              >
                Discover Deals
              </Link>
            </Magnetic>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={reduce ? undefined : { opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.85 }}
            className="mt-5"
          >
            <Link
              href="/finder"
              className="group/f inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
            >
              <Sparkles
                className="size-4 text-primary transition-transform group-hover/f:rotate-12 group-hover/f:scale-110"
                aria-hidden="true"
              />
              Not sure? Try the phone finder
              <ArrowRight
                className="size-3.5 transition-transform group-hover/f:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </motion.div>

          {/* live numbers from the real catalog */}
          {stats.length > 0 && (
            <motion.dl
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={reduce ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1, ease: EASE }}
              className="mt-10 grid max-w-xl divide-x divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-card/50 backdrop-blur"
              style={{
                gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))`,
              }}
            >
              {stats.map((s) => (
                <div
                  key={s.key}
                  className="px-4 py-3.5 transition-colors hover:bg-primary/5 sm:px-5"
                >
                  <dd className="font-display text-lg font-extrabold text-foreground sm:text-2xl">
                    {s.node(reduce)}
                  </dd>
                  <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    {s.label}
                  </dt>
                </div>
              ))}
            </motion.dl>
          )}
        </div>

        {lead && (
          <motion.div
            style={reduce ? undefined : { y: stageY }}
            onPointerEnter={() => setHoverPaused(true)}
            onPointerLeave={() => setHoverPaused(false)}
            onFocusCapture={() => setHoverPaused(true)}
            onBlurCapture={() => setHoverPaused(false)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={lead.slug}
                exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
              >
                <Stage product={lead} reduce={reduce} first={!switched} />
              </motion.div>
            </AnimatePresence>

            {featured.length > 1 && (
              <div
                className="mx-auto mt-4 flex max-w-md items-center justify-between gap-3"
                role="group"
                aria-label="Featured phones"
              >
                <div className="flex items-center gap-2">
                  {featured.map((p, i) => (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => go(i)}
                      aria-label={`Show ${p.name}`}
                      aria-current={i === index % featured.length}
                      className={cn(
                        "size-12 overflow-hidden rounded-xl border bg-card/60 p-1 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/60 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none",
                        i === index % featured.length
                          ? "border-primary shadow-lg shadow-primary/20"
                          : "border-white/10 opacity-70 hover:opacity-100",
                      )}
                    >
                      <ProductPhoto
                        product={p}
                        label={p.name}
                        className="size-full bg-transparent"
                      />
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className={ctrl}
                    onClick={() => go(index - 1)}
                    aria-label="Previous phone"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  {!reduce && (
                    <button
                      type="button"
                      className={ctrl}
                      onClick={() => setUserPaused((v) => !v)}
                      aria-pressed={userPaused}
                      aria-label={
                        userPaused ? "Resume slideshow" : "Pause slideshow"
                      }
                    >
                      {userPaused ? (
                        <Play className="size-4" />
                      ) : (
                        <Pause className="size-4" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    className={ctrl}
                    onClick={() => go(index + 1)}
                    aria-label="Next phone"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
                <p className="sr-only" aria-live="polite">
                  Showing {lead.name}
                </p>
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* scroll cue */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 lg:block"
      >
        <span className="flex h-8 w-5 items-start justify-center rounded-full border border-white/20 pt-1.5">
          <span className="size-1 rounded-full bg-primary motion-safe:animate-bounce" />
        </span>
      </div>
    </section>
  );
}
