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
  Crown,
  Flame,
  Headset,
  Lock,
  Pause,
  PiggyBank,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Truck,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Magnetic } from "@/components/animations/magnetic";
import { ProductPhoto } from "@/components/product/product-photo";
import { useCatalogProducts } from "@/providers/catalog-provider";
import { useSite } from "@/providers/tenant-provider";
import { installmentOptions } from "@/lib/payments/installments";
import { deriveBrands } from "@/lib/catalog/taxonomy";
import { formatPrice } from "@/lib/utils/format";
import { SITE } from "@/lib/constants/site";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1];
const ROTATE_MS = 6000;
const MAX_FEATURED = 4;

// Default copy. Shop ne apni tagline/description likhi ho to wohi dikhti hai (pehle jaisa).
const DEFAULT_LINES = [
  { text: "Find Your Next" },
  { text: "Perfect Smartphone.", accent: true },
];
const DEFAULT_TEXT =
  "Genuine smartphones at clear prices, with real stock and a team you can reach when you need help. Compare models, check the price, and order with confidence.";

// Routes. `product`, `shop`, `finder` aur deals wahi hain jo pehle se project mein hain.
// `brand` aur `collection` meri andaza hain: apne asli routes ke mutabiq yahan ek jagah badal dein.
const ROUTES = {
  shop: "/shop",
  deals: "/#deals",
  finder: "/finder",
  product: (slug) => `/product/${slug}`,
  brand: (slug) => `/brand/${slug}`,
  collection: (key) => `/shop?collection=${key}`,
};

// `site.benefits` mein [{ icon, title, text }] do to wohi dikhte hain (icon: shield | truck | support | warranty | lock | wallet).
const BENEFIT_ICONS = {
  shield: ShieldCheck,
  truck: Truck,
  support: Headset,
  warranty: BadgeCheck,
  lock: Lock,
  wallet: Wallet,
};

// Sirf wohi wade jo asli data se sabit hote hain. Delivery ya "genuine" jaise wade tabhi aate hain jab shop khud `site.benefits` mein likhe.
function resolveBenefits(site, pool) {
  if (Array.isArray(site.benefits) && site.benefits.length) {
    return site.benefits
      .filter((b) => b && b.title)
      .slice(0, 5)
      .map((b) => ({
        key: b.title,
        icon: BENEFIT_ICONS[b.icon] ?? ShieldCheck,
        title: b.title,
        text: b.text,
      }));
  }
  const out = [];
  const warranted = pool.filter((p) => p.warranty).length;
  if (warranted)
    out.push({
      key: "warranty",
      icon: BadgeCheck,
      title: "Warranty support",
      text: `Warranty listed on ${warranted} model${warranted === 1 ? "" : "s"}.`,
    });
  if (site.installments?.enabled)
    out.push({
      key: "installments",
      icon: Wallet,
      title: "Easy installments",
      text: "See monthly plans on each product page.",
    });
  if (site.whatsapp || site.phone)
    out.push({
      key: "support",
      icon: Headset,
      title: "Customer support",
      text: site.whatsapp
        ? "Chat with us on WhatsApp."
        : "Call us with any question.",
    });
  return out;
}

const was = (p) => Number(p.compareAtPrice ?? p.oldPrice) || 0;
const discountPct = (p) =>
  was(p) > p.price && p.price > 0
    ? Math.round(((was(p) - p.price) / was(p)) * 100)
    : 0;
const isLow = (p) => typeof p.stock === "number" && p.stock > 0 && p.stock <= 5;
const monthlyPlan = (p, site) =>
  installmentOptions(p.price, site.installments).at(-1) ?? null;
const quantile = (sorted, q) =>
  sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))];

// Ek line ka mask-reveal (reduced motion mein seedha).
function Line({ children, i, reduce, accent }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <motion.span
        className={cn("block", accent && "text-primary")}
        initial={reduce ? false : { y: "105%" }}
        animate={reduce ? undefined : { y: 0 }}
        transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

// Floating chip: bahar wali layer pointer ke saath parallax karti hai, andar wali entrance chalati hai.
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
        className="flex items-center gap-2 rounded-full border border-foreground/10 bg-card/80 px-3 py-1.5 text-xs font-semibold text-foreground shadow-xl backdrop-blur-md"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

// Asli featured product ka stage: pointer par 3D tilt, chips ki parallax, halki floating, phone ke neeche parchhai.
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
  const plan = monthlyPlan(product, site);
  const off = discountPct(product);
  const low = isLow(product);
  const d = first ? 0 : -0.6; // baad ke switches par chips jaldi aate hain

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

  return (
    <div
      className="relative mx-auto aspect-[4/5] w-full max-w-[19rem] sm:max-w-md"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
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

      {/* phone ke neeche zameen par parchhai: phone upar jaye to chhoti aur halki */}
      <motion.div
        aria-hidden="true"
        animate={
          reduce
            ? undefined
            : { scaleX: [1, 0.86, 1], opacity: [0.5, 0.3, 0.5] }
        }
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-x-[24%] bottom-[8%] h-5 rounded-[100%] bg-black/50 blur-xl dark:bg-black/70"
      />

      <Link
        href={ROUTES.product(product.slug)}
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
            className="size-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.28)] transition-transform duration-500 motion-safe:group-hover/ph:scale-[1.04] dark:drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)]"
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
        <BadgeCheck
          className="size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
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
      {off > 0 && (
        <Chip
          className="right-0 bottom-[18%]"
          delay={1.05 + d}
          reduce={reduce}
          px={spx}
          py={spy}
          depth={22}
        >
          <span className="font-bold text-primary">-{off}%</span>
        </Chip>
      )}
      {plan && (
        <Chip
          className="bottom-[4%] left-[6%]"
          delay={1.2 + d}
          reduce={reduce}
          px={spx}
          py={spy}
          depth={12}
        >
          <Wallet className="size-4 text-primary" aria-hidden="true" />{" "}
          {formatPrice(plan.monthly)}/mo
        </Chip>
      )}
    </div>
  );
}

// Product ki asli maloomat ka glass panel. Rating, warranty, discount sirf tab jab data maujood ho.
function ShowcasePanel({ product }) {
  const site = useSite();
  const plan = monthlyPlan(product, site);
  const off = discountPct(product);
  const low = isLow(product);
  const rated = typeof product.rating === "number" && product.rating > 0;
  const tags = [
    product.badge,
    product.bestseller && "Best seller",
    low && "Limited stock",
    off > 0 && "Exclusive deal",
  ].filter(Boolean);

  return (
    <Link
      href={ROUTES.product(product.slug)}
      className="group/panel relative mt-3 block min-h-[8.5rem] rounded-2xl border border-foreground/10 bg-card/70 p-4 shadow-xl backdrop-blur-md transition-all duration-300 hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none motion-safe:hover:-translate-y-0.5 lg:-mt-6"
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-bold text-primary">
          <Sparkles className="size-3" aria-hidden="true" /> Featured product
        </span>
        {tags.slice(0, 2).map((t) => (
          <span
            key={t}
            className="rounded-full border border-foreground/10 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground"
          >
            {t}
          </span>
        ))}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {product.brandName && (
            <p className="text-xs text-muted-foreground">{product.brandName}</p>
          )}
          <p className="font-heading truncate text-lg font-bold sm:text-xl">
            {product.name}
          </p>
        </div>
        <div className="shrink-0 text-right">
          {off > 0 && (
            <p className="text-xs text-muted-foreground line-through">
              {formatPrice(was(product))}
            </p>
          )}
          <p className="font-display text-xl font-extrabold text-primary sm:text-2xl">
            {formatPrice(product.price)}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full",
              low ? "bg-amber-500" : "bg-emerald-500",
            )}
          />
          {low ? `Only ${product.stock} left` : "In stock"}
        </span>
        {rated && (
          <span className="inline-flex items-center gap-1">
            <Star
              className="size-3.5 fill-amber-400 text-amber-400"
              aria-hidden="true"
            />
            <span className="font-semibold text-foreground">
              {product.rating.toFixed(1)}
            </span>
            {product.reviewCount > 0 && <span>({product.reviewCount})</span>}
          </span>
        )}
        {product.warranty && (
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />{" "}
            {product.warranty}
          </span>
        )}
        {plan && <span>From {formatPrice(plan.monthly)}/month</span>}
        <span className="ml-auto inline-flex items-center gap-1 font-semibold text-foreground">
          View details{" "}
          <ArrowRight
            className="size-3.5 transition-transform group-hover/panel:translate-x-1"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}

// Ginti wala number (asli value screen reader ke liye maujood rehti hai).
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
  "grid size-9 place-items-center rounded-full border border-foreground/15 bg-card/60 text-foreground backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-primary/10 active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none";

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

  // Featured: sirf asli, stock wale products (4 tak).
  const featured = useMemo(
    () => products.filter((p) => p.stock > 0).slice(0, MAX_FEATURED),
    [products],
  );
  const n = featured.length;
  const [index, setIndex] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [switched, setSwitched] = useState(false);
  const active = n ? index % n : 0;
  const lead = n ? featured[active] : null;
  const canRotate = !reduce && !userPaused && !hoverPaused && n > 1;

  // Autoplay ek progress value se chalta hai: wohi value active thumbnail ki patti bhi bharti hai.
  // Pause karne par wahin ruk jata hai, resume par wahin se chalta hai.
  const progress = useMotionValue(0);
  useEffect(() => {
    if (!canRotate) return;
    const remaining = Math.max(0.05, (1 - progress.get()) * (ROTATE_MS / 1000));
    const controls = animate(progress, 1, {
      duration: remaining,
      ease: "linear",
      onComplete: () => {
        progress.set(0);
        setSwitched(true);
        setIndex((i) => (i + 1) % n);
      },
    });
    return () => controls.stop();
  }, [canRotate, index, n, progress]);

  function go(i) {
    if (!n) return;
    progress.set(0);
    setSwitched(true);
    setIndex(((i % n) + n) % n);
  }
  function onKeyDown(e) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(active - 1);
    }
  }
  // Touch: ungli se ghumao (upar neeche scroll waise hi chalta hai).
  function onPanEnd(_, info) {
    if (
      Math.abs(info.offset.x) > 60 &&
      Math.abs(info.offset.x) > Math.abs(info.offset.y) * 1.5
    )
      go(active + (info.offset.x < 0 ? 1 : -1));
  }

  // Asli catalog se numbers; data na ho to woh hissa chhup jata hai.
  const pool = catalog.length ? catalog : products;
  const stats = useMemo(() => {
    const prices = pool.filter((p) => p.price > 0).map((p) => p.price);
    const brands = new Set(pool.map((p) => p.brandName).filter(Boolean)).size;
    const categories = new Set(pool.map((p) => p.category).filter(Boolean))
      .size;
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
    if (categories)
      list.push({
        key: "categories",
        label: "Categories",
        node: (r) => <CountUp to={categories} reduce={r} />,
      });
    if (prices.length)
      list.push({
        key: "from",
        label: "Prices from",
        node: () => <span>{formatPrice(Math.min(...prices))}</span>,
      });
    return list;
  }, [pool]);

  const benefits = useMemo(() => resolveBenefits(site, pool), [site, pool]);

  // Discovery: brands aur collections, sab asli catalog se. Khali collection ka tile nahi banta.
  const discovery = useMemo(() => {
    const prices = pool
      .filter((p) => p.price > 0)
      .map((p) => p.price)
      .sort((a, b) => a - b);
    const tiles = [];
    if (pool.length)
      tiles.push({
        key: "latest",
        icon: Smartphone,
        title: "Latest smartphones",
        meta: `${pool.length} model${pool.length === 1 ? "" : "s"}`,
        href: ROUTES.collection("latest"),
      });
    if (prices.length >= 4) {
      const top = pool.filter((p) => p.price >= quantile(prices, 0.75));
      const budget = pool.filter(
        (p) => p.price > 0 && p.price <= quantile(prices, 0.25),
      );
      if (top.length)
        tiles.push({
          key: "flagship",
          icon: Crown,
          title: "Premium flagships",
          meta: `From ${formatPrice(Math.min(...top.map((p) => p.price)))}`,
          href: ROUTES.collection("flagship"),
        });
      if (budget.length)
        tiles.push({
          key: "budget",
          icon: PiggyBank,
          title: "Budget-friendly",
          meta: `Up to ${formatPrice(Math.max(...budget.map((p) => p.price)))}`,
          href: ROUTES.collection("budget"),
        });
    }
    const onSale = pool.filter((p) => discountPct(p) > 0).length;
    if (onSale)
      tiles.push({
        key: "deals",
        icon: Flame,
        title: "Best smartphone deals",
        meta: `${onSale} on sale`,
        href: ROUTES.deals,
      });
    return { tiles, brands: deriveBrands(pool).slice(0, 8) };
  }, [pool]);

  const customTagline = site.tagline && site.tagline !== SITE.tagline;
  const customText = site.description && site.description !== SITE.description;
  const lines = customTagline ? [{ text: site.tagline }] : DEFAULT_LINES;
  const text = customText ? site.description : DEFAULT_TEXT;

  return (
    <section ref={ref} className="relative isolate overflow-hidden">
      {/* background lighting (dark aur light, dono theme mein) */}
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
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(128_128_128/0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgb(128_128_128/0.08)_1px,transparent_1px)] [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)] bg-[size:56px_56px]"
      />

      <div
        className={cn(
          "container-page grid items-center gap-10 py-12 sm:py-16 lg:py-24",
          lead && "lg:grid-cols-[1.1fr_1fr]",
        )}
      >
        <div className="max-w-2xl">
          <motion.p
            initial={reduce ? false : { opacity: 0 }}
            animate={reduce ? undefined : { opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-foreground/10 bg-card/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur"
          >
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full rounded-full bg-primary/60 motion-safe:animate-ping" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            Your Trusted Smartphone Destination
          </motion.p>

          <h1 className="font-heading text-[2.6rem] leading-[1.02] font-extrabold tracking-tight text-balance sm:text-6xl lg:text-7xl">
            {lines.map((l, i) => (
              <Line key={l.text} i={i} reduce={reduce} accent={l.accent}>
                {l.text}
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
                href={ROUTES.shop}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group relative h-12 overflow-hidden rounded-full px-8 text-base shadow-[0_0_40px_-8px] shadow-primary/60 transition-transform active:scale-[0.97]",
                )}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[400%] motion-reduce:hidden"
                />
                <span className="relative z-10 inline-flex items-center gap-2">
                  Explore Smartphones{" "}
                  <ArrowRight
                    className="transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </Magnetic>
            <Magnetic>
              <Link
                href={ROUTES.deals}
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "h-12 rounded-full border-foreground/15 bg-transparent px-8 text-base transition-transform hover:border-primary/60 hover:bg-primary/10 active:scale-[0.97]",
                )}
              >
                Discover Latest Deals
              </Link>
            </Magnetic>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={reduce ? undefined : { opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.85 }}
            className="mt-5 space-y-4"
          >
            <Link
              href={ROUTES.finder}
              className="group/f inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
            >
              <Sparkles
                className="size-4 text-primary transition-transform group-hover/f:rotate-12 group-hover/f:scale-110"
                aria-hidden="true"
              />
              Find the Right Phone for You
              <ArrowRight
                className="size-3.5 transition-transform group-hover/f:translate-x-1"
                aria-hidden="true"
              />
            </Link>
            {benefits.length > 0 && (
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
                {benefits.slice(0, 3).map(({ key, icon: Icon, title }) => (
                  <li key={key} className="inline-flex items-center gap-1.5">
                    <Icon className="size-4 text-primary" aria-hidden="true" />{" "}
                    {title}
                  </li>
                ))}
              </ul>
            )}
          </motion.div>

          {stats.length > 0 && (
            <motion.dl
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={reduce ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1, ease: EASE }}
              style={{ "--cols": stats.length }}
              className="mt-10 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 sm:grid-cols-[repeat(var(--cols),minmax(0,1fr))] max-sm:[&>*:last-child:nth-child(odd)]:col-span-2"
            >
              {stats.map((s) => (
                <div
                  key={s.key}
                  className="bg-card/80 px-4 py-3.5 backdrop-blur transition-colors hover:bg-primary/5 sm:px-5"
                >
                  <dd className="font-display text-lg font-extrabold text-foreground sm:text-2xl">
                    {s.node(reduce)}
                  </dd>
                  <dt className="text-xs font-medium text-muted-foreground">
                    {s.label}
                  </dt>
                </div>
              ))}
            </motion.dl>
          )}
        </div>

        {lead && (
          <motion.div
            role="region"
            aria-roledescription="carousel"
            aria-label="Featured smartphones"
            style={reduce ? undefined : { y: stageY, touchAction: "pan-y" }}
            onPanEnd={onPanEnd}
            onKeyDown={onKeyDown}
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
                <ShowcasePanel product={lead} />
              </motion.div>
            </AnimatePresence>

            {n > 1 && (
              <div
                className="mx-auto mt-4 flex max-w-md items-center justify-between gap-3"
                role="group"
                aria-label="Choose a featured phone"
              >
                <div className="flex items-center gap-2">
                  {featured.map((p, i) => (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => go(i)}
                      aria-label={`Show ${p.name}`}
                      aria-current={i === active}
                      className={cn(
                        "relative size-12 overflow-hidden rounded-xl border bg-card/60 p-1 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/60 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none",
                        i === active
                          ? "border-primary shadow-lg shadow-primary/20"
                          : "border-foreground/10 opacity-70 hover:opacity-100",
                      )}
                    >
                      <ProductPhoto
                        product={p}
                        label={p.name}
                        className="size-full bg-transparent"
                      />
                      {i === active && !reduce && (
                        <motion.span
                          aria-hidden="true"
                          style={{ scaleX: progress }}
                          className="absolute inset-x-1 bottom-0.5 h-0.5 origin-left rounded-full bg-primary"
                        />
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className={ctrl}
                    onClick={() => go(active - 1)}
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
                    onClick={() => go(active + 1)}
                    aria-label="Next phone"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
            {/* Autoplay mein har 6 second announce na ho; pause par announce */}
            <p className="sr-only" aria-live={canRotate ? "off" : "polite"}>
              Showing {lead.name}, {active + 1} of {n}
            </p>
          </motion.div>
        )}
      </div>

      {/* Trust strip: har wada asli data ya shop ki apni `site.benefits` se */}
      {benefits.length > 0 && (
        <div className="container-page pb-6">
          <ul
            style={{ "--n": benefits.length }}
            className="grid gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 sm:grid-cols-2 lg:grid-cols-[repeat(var(--n),minmax(0,1fr))]"
          >
            {benefits.map(({ key, icon: Icon, title, text }) => (
              <li
                key={key}
                className="flex items-start gap-3 bg-card/70 p-4 backdrop-blur"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{title}</p>
                  {text && (
                    <p className="text-xs text-muted-foreground">{text}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Discovery: brands aur collections */}
      {(discovery.tiles.length > 0 || discovery.brands.length > 0) && (
        <nav
          aria-label="Explore smartphones"
          className="container-page space-y-4 pb-12 sm:pb-16"
        >
          {discovery.brands.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="shrink-0 text-sm font-semibold">
                Shop by brand
              </span>
              {discovery.brands.map((b) => (
                <Link
                  key={b.slug}
                  href={ROUTES.brand(b.slug)}
                  className="shrink-0 rounded-full border border-foreground/10 bg-card/60 px-3.5 py-1.5 text-sm font-medium transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-primary/10 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none motion-reduce:hover:translate-y-0"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          )}
          {discovery.tiles.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {discovery.tiles.map(({ key, icon: Icon, title, meta, href }) => (
                <li key={key} className="min-w-0">
                  <Link
                    href={href}
                    className="group/t flex h-full items-center gap-3 rounded-2xl border border-foreground/10 bg-card/60 p-3.5 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none motion-reduce:hover:translate-y-0"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover/t:bg-primary group-hover/t:text-primary-foreground">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {meta}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 xl:block"
      >
        <span className="flex h-8 w-5 items-start justify-center rounded-full border border-foreground/20 pt-1.5">
          <span className="size-1 rounded-full bg-primary motion-safe:animate-bounce" />
        </span>
      </div>
    </section>
  );
}
