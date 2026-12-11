"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  DollarSign,
  Package,
  ShoppingBag,
  Tag,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CountUp } from "@/components/animations/count-up";
import { TiltCard } from "@/components/shared/tilt-card";
import { cn } from "@/lib/utils";

// Server page se component function nahi bheje ja sakte, isliye icon ka naam (string) aata hai.
const ICONS = {
  orders: ShoppingBag,
  revenue: DollarSign,
  products: Package,
  lowStock: AlertTriangle,
  stock: Boxes,
  coupon: Tag,
  report: BarChart3,
};

// Viewport mein aate hi section 3D mein seedha hota hai (ek baar). `delay` ab sach mein kaam karta hai.
// Pehle scroll-scrub tha: page ke bilkul neeche wale section ko kabhi poora scroll nahi milta tha, to woh dhundla/tilted reh jata tha.
export function Reveal({ children, className, delay = 0 }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <div style={{ perspective: 1000 }} className={className}>
      <motion.div
        initial={{ opacity: 0, y: 32, rotateX: 12 }}
        whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
        viewport={{ once: true, margin: "0px 0px -8% 0px" }}
        transition={{
          type: "spring",
          stiffness: 120,
          damping: 24,
          mass: 0.6,
          delay,
        }}
        style={{ transformOrigin: "50% 100%" }}
      >
        {children}
      </motion.div>
    </div>
  );
}

// Stat card: ginti wali animation + 3D tilt (shared TiltCard, duplicate Tilt hata diya).
// `delta` (optional, percent): up/down chip dikhata hai.
export function StatCard({ icon, label, value, hint, money, href, delta }) {
  const Icon = ICONS[icon] ?? Package;
  const hasDelta = typeof delta === "number" && delta !== 0;
  const up = delta >= 0;
  const body = (
    <Card className="group/stat text-center h-full transition-shadow hover:shadow-lg">
      <CardContent className="flex items-center gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover/stat:-rotate-6 group-hover/stat:scale-110 motion-reduce:transition-none">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted-foreground uppercase">
            {label}
          </p>
          <p className="font-heading text-2xl font-extrabold">
            <CountUp value={Number(value) || 0} prefix={money ? "Rs. " : ""} />
          </p>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            {hasDelta && (
              <span
                className={
                  "inline-flex items-center font-semibold " +
                  (up ? "text-accent" : "text-destructive")
                }
              >
                {up ? (
                  <ArrowUpRight className="size-3.5" />
                ) : (
                  <ArrowDownRight className="size-3.5" />
                )}
                {Math.abs(delta)}%
              </span>
            )}
            {hint && <span>{hint}</span>}
          </div>
        </div>
        {href && (
          <ArrowUpRight
            aria-hidden="true"
            className="ml-auto size-4 shrink-0 -translate-x-1 translate-y-1 text-muted-foreground opacity-0 transition-all duration-200 group-hover/stat:translate-x-0 group-hover/stat:translate-y-0 group-hover/stat:opacity-100"
          />
        )}
      </CardContent>
    </Card>
  );
  return (
    <TiltCard max={6} className="rounded-2xl">
      {href ? (
        <Link
          href={href}
          className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {body}
        </Link>
      ) : (
        body
      )}
    </TiltCard>
  );
}

// Underline + sliding arrow wala link.
export function ArrowLink({ href, children, className }) {
  return (
    <Link
      href={href}
      className={cn(
        "group/al mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary",
        className,
      )}
    >
      <span className="relative">
        {children}
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/al:scale-x-100"
        />
      </span>
      <ArrowRight
        aria-hidden="true"
        className="size-3.5 transition-transform duration-200 group-hover/al:translate-x-1"
      />
    </Link>
  );
}

function ActionIcon({ name }) {
  const Icon = ICONS[name] ?? Package;
  return <Icon className="size-5" />;
}

// Quick actions: ek-click cards + single-key shortcuts (jin par `single` ho).
export function QuickActions({ actions }) {
  const router = useRouter();
  useEffect(() => {
    function onKey(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable)
      )
        return;
      const hit = actions.find(
        (a) => a.single && a.key === e.key.toLowerCase(),
      );
      if (hit) router.push(hit.href);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions, router]);

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {actions.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-keyshortcuts={a.single ? a.key : undefined}
          className="group/qa flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover/qa:bg-primary group-hover/qa:text-primary-foreground">
            <ActionIcon name={a.icon} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="relative inline-block text-sm font-bold">
              {a.label}
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/qa:scale-x-100"
              />
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {a.hint}
            </span>
          </span>
          {a.single && (
            <kbd className="hidden rounded border bg-muted px-1.5 text-[10px] font-bold text-muted-foreground sm:inline">
              {a.key.toUpperCase()}
            </kbd>
          )}
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 -translate-x-1 text-muted-foreground opacity-0 transition-all duration-200 group-hover/qa:translate-x-0 group-hover/qa:opacity-100"
          />
        </Link>
      ))}
    </div>
  );
}
