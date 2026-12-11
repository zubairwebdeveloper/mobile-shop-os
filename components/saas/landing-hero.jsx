"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Magnetic } from "@/components/animations/magnetic";
import { CountUp } from "@/components/animations/count-up";
import { cn } from "@/lib/utils";

// Sab kuch sample/demo hai (neeche "Sample data" likha hai) — asli shop ka data nahi.
const ROWS = [
  ["iPhone 15 Pro", "Rs. 389,000", "Paid"],
  ["Galaxy S24", "Rs. 244,500", "Packed"],
  ["Redmi Note 13", "Rs. 62,000", "New"],
];
const EVENTS = [
  { icon: ShoppingBag, text: "New order from your store" },
  { icon: AlertTriangle, text: "Low stock alert: 3 items" },
  { icon: ShieldCheck, text: "Warranty registered by IMEI" },
];

function Mock() {
  const reduce = useReducedMotion();
  const [ev, setEv] = useState(0);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotateY = useSpring(
    useTransform(mx, [0, 1], reduce ? [0, 0] : [-10, 10]),
    { stiffness: 160, damping: 20 },
  );
  const rotateX = useSpring(
    useTransform(my, [0, 1], reduce ? [0, 0] : [8, -8]),
    { stiffness: 160, damping: 20 },
  );

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setEv((n) => (n + 1) % EVENTS.length), 3200);
    return () => clearInterval(t);
  }, [reduce]);

  const E = EVENTS[reduce ? 0 : ev];

  return (
    <div
      style={{ perspective: 1100 }}
      className="mx-auto w-full max-w-md"
      aria-hidden="true"
    >
      <motion.div
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width);
          my.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          mx.set(0.5);
          my.set(0.5);
        }}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="relative"
      >
        <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/25 via-accent/15 to-transparent blur-2xl" />
        <div className="rounded-3xl border bg-card p-5 shadow-soft">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-display text-sm font-semibold">Today</p>
            <Badge variant="mint">
              <TrendingUp /> +18%
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-muted/60 p-3">
              <p className="text-xs text-muted-foreground">Orders</p>
              <p className="mt-1 font-display text-lg font-bold">
                <CountUp value={24} />
              </p>
            </div>
            <div className="rounded-2xl bg-muted/60 p-3">
              <p className="text-xs text-muted-foreground">Revenue</p>
              <p className="mt-1 font-display text-lg font-bold">Rs. 1.2M</p>
            </div>
            <div className="rounded-2xl bg-muted/60 p-3">
              <p className="text-xs text-muted-foreground">Low stock</p>
              <p className="mt-1 font-display text-lg font-bold">
                <CountUp value={3} />
              </p>
            </div>
          </div>
          <ul className="mt-4 divide-y text-sm">
            {ROWS.map(([n, p, s]) => (
              <li key={n} className="flex items-center gap-3 py-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Smartphone className="size-4" />
                </span>
                <span className="flex-1 font-medium">{n}</span>
                <span className="text-muted-foreground">{p}</span>
                <Badge variant="secondary">{s}</Badge>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            Sample data
          </p>
        </div>

        {/* Alag depth par tairta notification (translateZ) */}
        <div
          style={{ transform: "translateZ(50px)" }}
          className="absolute -bottom-5 -left-4 min-w-56 overflow-hidden rounded-2xl border bg-card px-3 py-2 text-xs font-medium shadow-lg"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={ev}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="flex items-center gap-2"
            >
              <E.icon className="size-4 text-primary" /> {E.text}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

export function LandingHero({ trialDays }) {
  const reduce = useReducedMotion();
  const fade = (d = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay: d },
        };
  // Scroll par hero halka peeche hat'ta hai (parallax).
  const { scrollY } = useScroll();
  const shift = useTransform(scrollY, [0, 500], reduce ? [0, 0] : [0, -40]);
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-primary/10 to-transparent" />
      <div className="container-page grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <motion.div {...fade(0)}>
            <Badge variant="mint">
              <BadgeCheck /> {trialDays}-day free trial · no card needed
            </Badge>
          </motion.div>
          <motion.h1
            {...fade(0.08)}
            className="mt-5 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl"
          >
            Your mobile shop,{" "}
            <span className="text-gradient-brand">online in minutes</span>
          </motion.h1>
          <motion.p
            {...fade(0.16)}
            className="mt-5 max-w-xl text-lg text-muted-foreground"
          >
            Get your own storefront and a complete back office: products,
            orders, IMEI devices, warranties, repairs, coupons and an AI
            assistant.
          </motion.p>
          <motion.div
            {...fade(0.24)}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <Magnetic>
              <Link
                href="/signup"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95",
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  Create your shop{" "}
                  <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
            </Magnetic>
            <a
              href="#pricing"
              className="group/pr inline-flex items-center gap-1.5 text-base font-semibold"
            >
              <span className="relative">
                See pricing
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 left-0 h-0.5 w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover/pr:scale-x-100"
                />
              </span>
              <ArrowRight className="size-4 transition-transform duration-300 group-hover/pr:translate-x-1" />
            </a>
          </motion.div>
        </div>
        <motion.div {...fade(0.2)}>
          <motion.div style={{ y: shift }}>
            <Mock />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
