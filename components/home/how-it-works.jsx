"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Boxes,
  PackageCheck,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Yeh sach mein ek sequence hai, isliye numbered steps. Copy general hai (shop-specific wade nahi).
const STEPS = [
  {
    icon: Boxes,
    title: "Pick your device",
    text: "Browse, compare specs side by side and save favourites to your wishlist.",
  },
  {
    icon: Wallet,
    title: "Place the order",
    text: "Pay with cash on delivery, bank transfer or wallet. You choose at checkout.",
  },
  {
    icon: PackageCheck,
    title: "Track it",
    text: "Use your order reference on the track page to see where it is.",
  },
  {
    icon: ShieldCheck,
    title: "Stay covered",
    text: "Warranty and repair requests go to the same shop that sold it to you.",
  },
];

function Step({ step, i, progress, reduce }) {
  const start = i / STEPS.length;
  const end = (i + 1) / STEPS.length;
  const lit = useTransform(
    progress,
    [Math.max(0, start - 0.12), start + 0.05, end],
    reduce ? [1, 1, 1] : [0.35, 1, 1],
  );
  const x = useTransform(
    progress,
    [Math.max(0, start - 0.12), start + 0.05],
    reduce ? [0, 0] : [24, 0],
  );
  // Icon tile fills with the brand colour as this step is reached.
  const fill = useTransform(
    progress,
    [Math.max(0, start - 0.02), start + 0.06],
    reduce ? [1, 1] : [0, 1],
  );
  const Icon = step.icon;
  return (
    <motion.li
      id={`how-step-${i}`}
      style={{ opacity: lit, x }}
      className="relative z-10 scroll-mt-28"
    >
      {/* 3D hover lives on an inner wrapper so it never fights the scroll transform above */}
      <div className="[perspective:900px]">
        <div className="group relative flex gap-4 rounded-2xl border bg-card p-5 transition-all duration-300 [transform-style:preserve-3d] hover:border-primary/50 hover:shadow-xl hover:shadow-primary/10 motion-safe:md:hover:[transform:rotateX(2deg)_rotateY(-3deg)_translateY(-3px)]">
          <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary/10 text-primary transition-transform duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110">
            <motion.span
              aria-hidden="true"
              style={{ opacity: fill }}
              className="absolute inset-0 bg-primary"
            />
            <Icon className="relative size-5" />
            <motion.span
              aria-hidden="true"
              style={{ opacity: fill }}
              className="absolute inset-0 grid place-items-center text-primary-foreground"
            >
              <Icon className="size-5" />
            </motion.span>
          </span>
          <div>
            <h3 className="font-heading text-base font-bold">
              <span className="mr-2 text-primary">{i + 1}.</span>
              {step.title}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {step.text}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-4 font-display text-5xl font-extrabold text-foreground/[0.04] transition-colors duration-300 group-hover:text-primary/10"
          >
            {i + 1}
          </span>
        </div>
      </div>
    </motion.li>
  );
}

// Sticky storytelling: heading left mein tikti hai, steps scroll ke saath roshan hote hain.
export function HowItWorks() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.8", "end 0.6"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.4,
  });
  const [active, setActive] = useState(0);

  useMotionValueEvent(progress, "change", (v) => {
    const n = Math.min(
      STEPS.length - 1,
      Math.max(0, Math.floor((v + 0.04) * STEPS.length)),
    );
    setActive((cur) => (cur === n ? cur : n));
  });

  function jump(i) {
    document
      .getElementById(`how-step-${i}`)
      ?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "center",
      });
  }

  return (
    <section
      ref={ref}
      aria-labelledby="how-heading"
      className="container-page mt-16 sm:mt-20"
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2
            id="how-heading"
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
          >
            From browsing to warranty, in one place
          </h2>
          <p className="mt-2 max-w-md text-muted-foreground">
            Four simple steps. Sign in to place an order and track it later.
          </p>

          <div
            className="mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-muted"
            aria-hidden="true"
          >
            <motion.div
              style={{ scaleX: progress }}
              className="h-full origin-left rounded-full bg-primary"
            />
          </div>

          {/* step counter + jump dots */}
          <div className="mt-4 flex items-center gap-3">
            <p
              className="text-sm font-semibold tabular-nums text-muted-foreground"
              aria-live="off"
            >
              Step <span className="text-primary">{active + 1}</span> of{" "}
              {STEPS.length}
            </p>
            <div
              className="flex items-center gap-1.5"
              role="group"
              aria-label="Jump to step"
            >
              {STEPS.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => jump(i)}
                  aria-label={`Go to step ${i + 1}: ${s.title}`}
                  aria-current={i === active ? "step" : undefined}
                  className={cn(
                    "h-2 rounded-full transition-all duration-300 hover:bg-primary/70 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none",
                    i === active
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted-foreground/30",
                  )}
                />
              ))}
            </div>
          </div>

          <Link
            href="/shop"
            className={cn(
              buttonVariants({ size: "lg" }),
              "group/cta relative mt-6 hidden overflow-hidden rounded-full shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/30 active:scale-[0.97] lg:inline-flex",
            )}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/cta:translate-x-[400%]"
            />
            <span className="relative z-10 inline-flex items-center gap-2">
              Start shopping{" "}
              <ArrowRight className="transition-transform group-hover/cta:translate-x-1" />
            </span>
          </Link>
        </div>

        <ol className="relative space-y-4">
          {/* connector: shows in the gaps between the (opaque) cards and fills as you scroll */}
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-[2.6rem] z-0 w-0.5 -translate-x-1/2 rounded-full bg-border"
          />
          <motion.span
            aria-hidden="true"
            style={{ scaleY: progress }}
            className="absolute top-0 bottom-0 left-[2.6rem] z-0 w-0.5 origin-top -translate-x-1/2 rounded-full bg-primary"
          />
          {STEPS.map((s, i) => (
            <Step
              key={s.title}
              step={s}
              i={i}
              progress={progress}
              reduce={reduce}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}
