"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Percent, RefreshCcw } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { ProductPhoto } from "@/components/product/product-photo";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { discountPercent, formatPrice } from "@/lib/utils/format";
import { SectionHeading } from "@/components/shared/section-heading";

/* ───────────────────── 3D tilt card shell ───────────────────── */

function TiltCard({
  children,
  className,
  glareClass = "rgb(255 255 255 / 0.14)",
  reduce,
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 22 });
  const sy = useSpring(y, { stiffness: 200, damping: 22 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [3.5, -3.5]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-4.5, 4.5]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${gx}% ${gy}%, ${glareClass}, transparent 60%)`;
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
      style={{ perspective: 1100 }}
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
        animate={reduce ? undefined : { scale: hovered ? 1.015 : 1 }}
        transition={{ type: "spring", stiffness: 240, damping: 22 }}
        className={cn(
          "relative h-full overflow-hidden will-change-transform transition-shadow duration-300 hover:shadow-2xl",
          className,
        )}
      >
        {children}
        {!reduce && (
          <motion.span
            aria-hidden="true"
            style={{ background: glare, opacity: hovered ? 1 : 0 }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          />
        )}
      </motion.div>
    </div>
  );
}

/* Count-up that starts when scrolled into view (real value stays available to screen readers). */
function CountUp({ to, reduce }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduce) {
      setN(to);
      return;
    }
    if (!inView) return;
    const c = animate(0, to, {
      duration: 1.3,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setN(Math.round(v)),
    });
    return () => c.stop();
  }, [inView, to, reduce]);
  return (
    <span ref={ref}>
      <span className="sr-only">{to}</span>
      <span aria-hidden="true" className="tabular-nums">
        {n}
      </span>
    </span>
  );
}

/* Link styled with buttonVariants (no asChild), wrapped for lift + shine. */
function ShineLink({ href, variant, children, reduce }) {
  return (
    <motion.span
      className="mt-7 inline-flex"
      whileHover={reduce ? undefined : { y: -3, scale: 1.04 }}
      whileTap={reduce ? undefined : { scale: 0.95, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
    >
      <Link
        href={href}
        className={cn(
          buttonVariants({ variant, size: "lg" }),
          "group/cta relative overflow-hidden shadow-md transition-shadow hover:shadow-xl hover:shadow-primary/25",
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/cta:translate-x-[400%]"
        />
        <span className="relative z-10 inline-flex items-center gap-2">
          {children}{" "}
          <ArrowRight className="transition-transform group-hover/cta:translate-x-1" />
        </span>
      </Link>
    </motion.span>
  );
}

const priceOf = (p) => p.price ?? p.basePrice;

// Sirf asli data: discount % shop ke apne compareAtPrice se, refurbished card tab jab refurbished products hon.
export function Offers({ products = [] }) {
  const reduce = useReducedMotion();
  const live = products.filter(
    (p) => p.status !== "draft" && p.status !== "archived",
  );
  const discounted = live.filter(
    (p) => discountPercent(p.basePrice, p.compareAtPrice) > 0,
  );
  const best = Math.max(
    0,
    ...discounted.map((p) => discountPercent(p.basePrice, p.compareAtPrice)),
  );
  const refurbList = live.filter(
    (p) => p.condition === "Refurbished" || p.condition === "Used",
  );
  const refurb = refurbList.length;

  // Top 3 discounted products (real data) + cheapest pre-owned price.
  const topDeals = useMemo(
    () =>
      [...discounted]
        .map((p) => ({
          p,
          pct: discountPercent(p.basePrice, p.compareAtPrice),
        }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 3),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products],
  );
  const refurbFrom = useMemo(() => {
    const prices = refurbList.map(priceOf).filter((n) => n > 0);
    return prices.length ? Math.min(...prices) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  if (discounted.length === 0 && refurb === 0) return null;

  return (
    <section
      id="deals"
      className="container-page mt-16 scroll-mt-24 sm:mt-20"
      aria-labelledby="offers-heading"
    >
      <Reveal>
        <SectionHeading
          id="offers-heading"
          eyebrow="Offers"
          title="Deals worth a look"
        />
      </Reveal>
      <div
        className={cn(
          "grid gap-5",
          discounted.length > 0 && refurb > 0 && "lg:grid-cols-2",
        )}
      >
        {discounted.length > 0 && (
          <Reveal className="h-full">
            <TiltCard
              reduce={reduce}
              className="rounded-3xl bg-brand-dark p-8 text-white sm:p-10"
            >
              <div
                aria-hidden="true"
                className="absolute -top-20 -right-20 size-72 rounded-full bg-primary/40 blur-[80px] motion-safe:animate-[gold-pulse_7s_ease-in-out_infinite]"
              />
              <div className="relative">
                <Badge variant="mint" className="bg-white/10 text-accent">
                  <Percent /> Limited time
                </Badge>
                <h3
                  className="mt-5 text-3xl font-extrabold sm:text-4xl"
                  style={reduce ? undefined : { transform: "translateZ(24px)" }}
                >
                  Save up to <CountUp to={best} reduce={reduce} />% on selected
                  products
                </h3>
                <p className="mt-3 max-w-md text-white/70">
                  {discounted.length}{" "}
                  {discounted.length === 1 ? "product is" : "products are"} on
                  offer right now.
                </p>

                {topDeals.length > 0 && (
                  <ul className="mt-6 space-y-2" aria-label="Biggest discounts">
                    {topDeals.map(({ p, pct }) => (
                      <li key={p.slug}>
                        <Link
                          href={`/product/${p.slug}`}
                          className="group/d flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2 pr-3 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-white/40 focus-visible:outline-none"
                        >
                          <span className="size-11 shrink-0 overflow-hidden rounded-lg bg-white/10 p-1">
                            <ProductPhoto
                              product={p}
                              label={p.name}
                              className="size-full bg-transparent"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {p.name}
                            </span>
                            <span className="block text-xs text-white/65">
                              {formatPrice(priceOf(p))}
                            </span>
                          </span>
                          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-bold text-accent">
                            -{pct}%
                          </span>
                          <ArrowRight
                            className="size-4 text-white/50 transition-transform group-hover/d:translate-x-1"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                <ShineLink href="/deals" variant="mint" reduce={reduce}>
                  See all deals
                </ShineLink>
              </div>
            </TiltCard>
          </Reveal>
        )}
        {refurb > 0 && (
          <Reveal delay={0.1} className="h-full">
            <TiltCard
              reduce={reduce}
              glareClass="rgb(37 99 235 / 0.10)"
              className="rounded-3xl border bg-card p-8 sm:p-10"
            >
              <div
                aria-hidden="true"
                className="absolute -right-16 -bottom-16 size-64 rounded-full bg-accent/20 blur-[70px]"
              />
              <div className="relative">
                <Badge variant="secondary">
                  <RefreshCcw className="motion-safe:animate-[spin_8s_linear_infinite]" />{" "}
                  Pre-owned
                </Badge>
                <h3
                  className="mt-5 text-3xl font-extrabold sm:text-4xl"
                  style={reduce ? undefined : { transform: "translateZ(24px)" }}
                >
                  Used and refurbished phones
                </h3>
                <p className="mt-3 max-w-md text-muted-foreground">
                  {refurb} {refurb === 1 ? "device" : "devices"} at a friendlier
                  price. Check each listing for its condition and warranty.
                </p>
                {refurbFrom != null && (
                  <p className="mt-5 inline-flex items-baseline gap-2 rounded-xl border bg-muted/50 px-4 py-2.5">
                    <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      From
                    </span>
                    <span className="font-display text-xl font-extrabold text-primary">
                      {formatPrice(refurbFrom)}
                    </span>
                  </p>
                )}
                <div>
                  <ShineLink href="/shop" variant="outline" reduce={reduce}>
                    Browse the shop
                  </ShineLink>
                </div>
              </div>
            </TiltCard>
          </Reveal>
        )}
      </div>
    </section>
  );
}
