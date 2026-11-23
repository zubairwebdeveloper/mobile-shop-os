"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, BadgeCheck, Wallet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ProductPhoto } from "@/components/product/product-photo";
import { useSite } from "@/providers/tenant-provider";
import { installmentOptions } from "@/lib/payments/installments";
import { formatPrice } from "@/lib/utils/format";
import { SITE } from "@/lib/constants/site";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1];
const FALLBACK_LINES = ["Technology.", "Designed to Move You."];
const FALLBACK_TEXT = "Discover premium smartphones, unbeatable prices, and the technology that keeps you one step ahead.";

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

function Chip({ className, children, delay, reduce }) {
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={reduce ? undefined : { opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.6, ease: EASE }}
      className={cn("absolute flex items-center gap-2 rounded-full border border-white/10 bg-card/80 px-3.5 py-2 text-xs font-semibold text-foreground shadow-xl backdrop-blur-md", className)}
    >
      {children}
    </motion.div>
  );
}

// Asli featured product ka stage: pointer par halka tilt, scroll par halka parallax. Reduced motion mein sab band.
function Stage({ product, reduce }) {
  const site = useSite();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [6, -6]), { stiffness: 120, damping: 18 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-8, 8]), { stiffness: 120, damping: 18 });
  const plan = installmentOptions(product.price, site.installments).at(-1);

  const onMove = (e) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-md" onPointerMove={onMove} onPointerLeave={onLeave}>
      {/* atmosphere: slow gold glow + thin orbit ring */}
      <div aria-hidden="true" className="absolute inset-[8%] rounded-full bg-primary/25 blur-[80px] motion-safe:animate-[gold-pulse_7s_ease-in-out_infinite]" />
      <svg aria-hidden="true" viewBox="0 0 400 400" className="absolute inset-0 size-full text-primary/35 motion-safe:animate-[ring-spin_90s_linear_infinite]">
        <circle cx="200" cy="200" r="180" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 10" />
        <circle cx="200" cy="200" r="140" fill="none" stroke="currentColor" strokeWidth="0.75" />
        <circle cx="200" cy="20" r="4" fill="currentColor" />
      </svg>

      <Link
        href={`/product/${product.slug}`}
        aria-label={`View ${product.name}`}
        className="absolute inset-[14%] block rounded-3xl focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none [perspective:900px]"
      >
        <motion.div
          style={reduce ? undefined : { rotateX: rx, rotateY: ry }}
          initial={reduce ? false : { opacity: 0, scale: 0.92, y: 30 }}
          animate={reduce ? undefined : { opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.25, ease: EASE }}
          className="size-full"
        >
          <motion.div animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} className="size-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)]">
            <ProductPhoto product={product} label={product.name} className="size-full bg-transparent" />
          </motion.div>
        </motion.div>
      </Link>

      <Chip className="top-[10%] left-0 max-w-[60%]" delay={0.9} reduce={reduce}>
        <BadgeCheck className="size-4 shrink-0 text-primary" /> <span className="truncate">{product.brandName || product.name}</span>
      </Chip>
      <Chip className="right-0 bottom-[16%]" delay={1.05} reduce={reduce}>
        <span className="font-display text-sm font-bold text-primary">{formatPrice(product.price)}</span>
      </Chip>
      {plan && (
        <Chip className="bottom-[4%] left-[6%]" delay={1.2} reduce={reduce}>
          <Wallet className="size-4 text-primary" /> {formatPrice(plan.monthly)}/mo
        </Chip>
      )}
    </div>
  );
}

export function Hero({ products = [] }) {
  const site = useSite();
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const stageY = useTransform(scrollYProgress, [0, 1], [0, 50]);
  const lead = products.find((p) => p.stock > 0) ?? null;
  // Shop ne apni tagline/description likhi ho to wohi; warna launch-style default copy.
  const customTagline = site.tagline && site.tagline !== SITE.tagline;
  const customText = site.description && site.description !== SITE.description;
  const lines = customTagline ? [site.tagline] : FALLBACK_LINES;
  const text = customText ? site.description : FALLBACK_TEXT;

  return (
    <section ref={ref} className="relative isolate overflow-hidden">
      {/* background lighting */}
      <motion.div aria-hidden="true" style={reduce ? undefined : { y: glowY }} className="pointer-events-none absolute -top-40 right-[-10%] -z-10 size-[42rem] rounded-full bg-primary/15 blur-[140px]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)] bg-[size:56px_56px]" />

      <div className={cn("container-page grid items-center gap-10 py-12 sm:py-16 lg:py-24", lead && "lg:grid-cols-[1.15fr_1fr]")}>
        <div className="max-w-2xl">
          <motion.p
            initial={reduce ? false : { opacity: 0 }}
            animate={reduce ? undefined : { opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-card/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur"
          >
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" /> {site.name}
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
            <Link href="/shop" className={cn(buttonVariants({ size: "lg" }), "group h-12 rounded-full px-8 text-base shadow-[0_0_40px_-8px] shadow-primary/60 transition-transform active:scale-[0.97]")}>
              Explore Smartphones <ArrowRight className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link href="/#deals" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 rounded-full border-white/15 bg-transparent px-8 text-base transition-transform hover:border-primary/60 hover:bg-primary/10 active:scale-[0.97]")}>
              Discover Deals
            </Link>
          </motion.div>
        </div>

        {lead && (
          <motion.div style={reduce ? undefined : { y: stageY }}>
            <Stage product={lead} reduce={reduce} />
          </motion.div>
        )}
      </div>
    </section>
  );
}
