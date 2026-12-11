"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "framer-motion";
import { ArrowRight, RotateCcw, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ProductPhoto } from "@/components/product/product-photo";
import { PriceTag } from "@/components/product/price-tag";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { MOCK_SCORES } from "@/data/mock/scores";
import { withBase } from "@/lib/tenant/path-mode";
import { useBase } from "@/providers/tenant-provider";
import { formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import { getBrandName } from "@/services/catalog";
import { useCatalogProducts } from "@/providers/catalog-provider";

const PRIORITIES = [
  {
    key: "camera",
    label: "Camera quality",
    hint: "Photos, video and low-light shots",
  },
  {
    key: "battery",
    label: "Battery life",
    hint: "How long it lasts per charge",
  },
  {
    key: "performance",
    label: "Performance",
    hint: "Gaming, multitasking and speed",
  },
];
const DEFAULT_BUDGET = 200000;
const DEFAULT_WEIGHTS = { camera: 3, battery: 3, performance: 3 };
// Ek click mein pasandeeda tarteeb (sirf sliders set hote hain).
const PRESETS = [
  ["Camera first", { camera: 5, battery: 2, performance: 2 }],
  ["Battery first", { camera: 2, battery: 5, performance: 2 }],
  ["Gaming", { camera: 1, battery: 3, performance: 5 }],
  ["Balanced", DEFAULT_WEIGHTS],
];
const BUDGETS = [50000, 100000, 200000, 300000];

function isTyping(el) {
  if (!el) return false;
  const t = el.tagName;
  return (
    t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable
  );
}

// Number badalne par purani se nayi tak ginti.
function AnimatedNumber({ value, suffix = "" }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce || from.current === value) {
      from.current = value;
      setN(value);
      return;
    }
    const c = animate(from.current, value, {
      duration: 0.5,
      ease: "easeOut",
      onUpdate: (v) => setN(Math.round(v)),
      onComplete: () => {
        from.current = value;
        setN(value);
      },
    });
    return () => {
      from.current = value;
      c.stop();
    };
  }, [value, reduce]);
  return (
    <span className="tabular-nums">
      {n}
      {suffix}
    </span>
  );
}

export function FinderClient() {
  const catalog = useCatalogProducts();
  const base = useBase();
  const reduce = useReducedMotion();
  const [budget, setBudget] = useState([DEFAULT_BUDGET]);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);

  const results = useMemo(() => {
    const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
    return catalog
      .filter((p) => MOCK_SCORES[p.slug] && p.price <= budget[0] && p.inStock)
      .map((p) => {
        const s = MOCK_SCORES[p.slug];
        const score =
          PRIORITIES.reduce((sum, { key }) => sum + s[key] * weights[key], 0) /
          total;
        return { product: p, match: Math.round(score * 10), scores: s };
      })
      .sort((a, b) => b.match - a.match)
      .slice(0, 3);
  }, [catalog, budget, weights]);

  function reset() {
    setBudget([DEFAULT_BUDGET]);
    setWeights(DEFAULT_WEIGHTS);
  }

  // R: reset (typing ke dauran band).
  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "r" || e.key === "R") {
        setBudget([DEFAULT_BUDGET]);
        setWeights(DEFAULT_WEIGHTS);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <div className="h-fit [perspective:1100px] lg:sticky lg:top-24">
        <Card className="relative overflow-hidden transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(1deg)_rotateY(1deg)_translateY(-2px)]">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-16 size-44 rounded-full bg-primary/10 blur-3xl"
          />
          <CardHeader className="relative">
            <CardTitle>Your preferences</CardTitle>
            <CardDescription>
              Adjust the sliders and results update instantly.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="finder-budget">
                  Maximum budget:{" "}
                  <span className="tabular-nums">{formatPrice(budget[0])}</span>
                </FieldLabel>
                <Slider
                  id="finder-budget"
                  min={30000}
                  max={400000}
                  step={5000}
                  value={budget}
                  onValueChange={setBudget}
                />
                <div className="flex flex-wrap gap-1.5">
                  {BUDGETS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={budget[0] === b}
                      onClick={() => setBudget([b])}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        budget[0] === b
                          ? "border-primary bg-primary/10 text-primary"
                          : "text-muted-foreground hover:border-primary/50 hover:text-primary",
                      )}
                    >
                      {formatPrice(b)}
                    </button>
                  ))}
                </div>
                <FieldDescription>
                  We only show phones at or below this price.
                </FieldDescription>
              </Field>

              <div
                className="flex flex-wrap gap-1.5"
                aria-label="Quick presets"
              >
                {PRESETS.map(([label, w]) => {
                  const active = PRIORITIES.every(
                    ({ key }) => weights[key] === w[key],
                  );
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setWeights(w)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "hover:border-primary/50 hover:text-primary",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {PRIORITIES.map(({ key, label, hint }) => (
                <Field key={key}>
                  <FieldLabel>
                    {label}:{" "}
                    <span className="tabular-nums">{weights[key]}/5</span>
                  </FieldLabel>
                  <Slider
                    min={0}
                    max={5}
                    step={1}
                    value={[weights[key]]}
                    onValueChange={([v]) =>
                      setWeights((w) => ({ ...w, [key]: v }))
                    }
                  />
                  <FieldDescription>{hint}</FieldDescription>
                </Field>
              ))}
              <Button variant="outline" onClick={reset} className="group/rs">
                <RotateCcw className="transition-transform duration-500 group-hover/rs:-rotate-180" />{" "}
                Reset
                <kbd className="ml-1 hidden rounded border bg-muted px-1.5 font-mono text-[10px] font-semibold text-muted-foreground lg:inline">
                  R
                </kbd>
              </Button>
            </FieldGroup>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-5" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {results.length === 0 ? (
            <motion.div
              key="none"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>No matches yet</CardTitle>
                  <CardDescription>
                    Try raising your budget to see more phones.
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>
          ) : (
            results.map(({ product, match, scores }, i) => (
              <motion.div
                key={product.id}
                layout={reduce ? false : "position"}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.97 }}
                transition={{
                  duration: 0.35,
                  delay: i * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <Tilt3D className="rounded-xl" max={3}>
                  <Card
                    className={cn(
                      "group/res overflow-hidden py-0 transition-colors",
                      i === 0 ? "border-primary/50" : "hover:border-primary/30",
                    )}
                  >
                    <div className="grid gap-0 sm:grid-cols-[14rem_1fr]">
                      <div className="overflow-hidden">
                        <ProductPhoto
                          product={product}
                          label={product.name}
                          className="aspect-[4/3] transition-transform duration-500 group-hover/res:scale-105 sm:aspect-auto sm:h-full"
                        />
                      </div>
                      <div className="space-y-3 p-6">
                        <div className="flex flex-wrap items-center gap-2">
                          {i === 0 && (
                            <Badge>
                              <Trophy /> Best match
                            </Badge>
                          )}
                          <Badge variant="mint">
                            <AnimatedNumber value={match} suffix="% match" />
                          </Badge>
                        </div>
                        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          {getBrandName(product.brand)}
                        </p>
                        <h3 className="font-heading text-xl font-bold">
                          {product.name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {product.summary}
                        </p>
                        <dl className="grid grid-cols-3 gap-3">
                          {PRIORITIES.map(({ key, label }) => (
                            <div key={key}>
                              <dt className="truncate text-[11px] text-muted-foreground">
                                {label.split(" ")[0]}
                              </dt>
                              <dd
                                className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
                                role="progressbar"
                                aria-label={`${label} rating`}
                                aria-valuemin={0}
                                aria-valuemax={10}
                                aria-valuenow={scores[key]}
                              >
                                <motion.div
                                  initial={false}
                                  animate={{
                                    width: `${Math.max(0, Math.min(10, scores[key])) * 10}%`,
                                  }}
                                  transition={{
                                    duration: reduce ? 0 : 0.6,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  className={cn(
                                    "h-full rounded-full",
                                    weights[key] >= 4
                                      ? "bg-primary"
                                      : "bg-primary/50",
                                  )}
                                />
                              </dd>
                            </div>
                          ))}
                        </dl>
                        <PriceTag
                          price={product.price}
                          compareAtPrice={product.compareAtPrice}
                        />
                        <Link
                          href={withBase(base, `/product/${product.slug}`)}
                          className="group/vd inline-flex items-center gap-1 text-sm font-semibold text-primary"
                        >
                          <span className="relative">
                            View details
                            <span
                              aria-hidden="true"
                              className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/vd:scale-x-100"
                            />
                          </span>
                          <ArrowRight className="size-4 transition-transform duration-300 group-hover/vd:translate-x-1" />
                        </Link>
                      </div>
                    </div>
                  </Card>
                </Tilt3D>
              </motion.div>
            ))
          )}
        </AnimatePresence>
        <p className="text-xs text-muted-foreground">
          Match scores use editorial demo ratings. Prices and stock come from
          the store catalog.
        </p>
      </div>
    </div>
  );
}
