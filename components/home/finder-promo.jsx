"use client";

import { useState } from "react";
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
  ArrowRight,
  BatteryFull,
  Camera,
  Gamepad2,
  Wallet,
} from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const POINTS = [
  { icon: Wallet, label: "Set your budget" },
  { icon: Camera, label: "Pick camera priority" },
  { icon: BatteryFull, label: "Choose battery life" },
  { icon: Gamepad2, label: "Rate gaming needs" },
];

/* ───────────────────── 3D tilt step card ───────────────────── */

function StepCard({ icon: Icon, label, index, reduce }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 240, damping: 20 });
  const sy = useSpring(y, { stiffness: 240, damping: 20 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [8, -8]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-9, 9]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(200px circle at ${gx}% ${gy}%, rgb(255 255 255 / 0.25), transparent 60%)`;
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
    <li
      style={{ perspective: 800 }}
      onPointerMove={onMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={reset}
    >
      <Reveal delay={index * 0.08} y={14}>
        <motion.div
          style={
            reduce
              ? undefined
              : { rotateX, rotateY, transformStyle: "preserve-3d" }
          }
          animate={reduce ? undefined : { scale: hovered ? 1.05 : 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
          className="group relative flex items-center gap-3 overflow-hidden rounded-2xl bg-muted/60 p-4 transition-[background-color,box-shadow] duration-300 will-change-transform hover:bg-muted hover:shadow-lg hover:shadow-primary/10"
        >
          <span
            className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/30 transition-transform duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110"
            style={reduce ? undefined : { transform: "translateZ(28px)" }}
          >
            <Icon className="size-5" />
            {/* step number badge */}
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full border border-background bg-card text-[9px] font-bold text-primary"
            >
              {index + 1}
            </span>
          </span>
          <span
            className="text-sm font-semibold"
            style={reduce ? undefined : { transform: "translateZ(14px)" }}
          >
            <span className="sr-only">Step {index + 1}: </span>
            {label}
          </span>
          {!reduce && (
            <motion.span
              aria-hidden="true"
              style={{ background: glare, opacity: hovered ? 1 : 0 }}
              className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
            />
          )}
        </motion.div>
      </Reveal>
    </li>
  );
}

/* ─────────────────────────────── section ─────────────────────────────── */

export function FinderPromo() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(80);
  const my = useMotionValue(20);
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${mx}% ${my}%, rgb(37 99 235 / 0.08), transparent 60%)`;
  const [hovered, setHovered] = useState(false);

  function onMove(e) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 100);
    my.set(((e.clientY - r.top) / r.height) * 100);
  }

  return (
    <section className="container-page mt-24" aria-labelledby="finder-heading">
      <Reveal>
        <div
          className="relative grid items-center gap-10 overflow-hidden rounded-3xl border bg-card p-8 shadow-soft sm:p-12 lg:grid-cols-2"
          onPointerMove={onMove}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
        >
          {!reduce && (
            <motion.div
              aria-hidden="true"
              style={{ background: spotlight, opacity: hovered ? 1 : 0 }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            />
          )}

          <div className="relative">
            <p className="font-display text-sm font-semibold tracking-widest text-primary uppercase">
              Smart Phone Finder
            </p>
            <h2
              id="finder-heading"
              className="mt-2 text-3xl font-extrabold sm:text-4xl"
            >
              Not sure which phone to buy?
            </h2>
            <p className="mt-3 text-muted-foreground">
              Tell us your budget and what matters most. We rank the best
              matches from our current catalog.
            </p>

            {/* wrapper animates; Link keeps buttonVariants (no asChild) */}
            <motion.span
              className="mt-7 inline-flex"
              whileHover={reduce ? undefined : { y: -3, scale: 1.04 }}
              whileTap={reduce ? undefined : { scale: 0.95, y: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
            >
              <Link
                href="/finder"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group/cta relative overflow-hidden shadow-md transition-shadow hover:shadow-xl hover:shadow-primary/30",
                )}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/cta:translate-x-[400%]"
                />
                <span className="relative z-10 inline-flex items-center gap-2">
                  Find my phone{" "}
                  <ArrowRight className="transition-transform duration-200 group-hover/cta:translate-x-1" />
                </span>
              </Link>
            </motion.span>
          </div>

          <ul className="relative grid gap-3 sm:grid-cols-2">
            {POINTS.map((p, i) => (
              <StepCard key={p.label} {...p} index={i} reduce={reduce} />
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
