"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";

import {
  BadgeCheck,
  Check,
  ChevronDown,
  ClipboardList,
  Copy,
  Info,
  MessageSquare,
  PackageOpen,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RatingStars } from "@/components/product/rating-stars";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

const PAGE = 5;

const PANEL = "w-full animate-in fade-in-0 slide-in-from-bottom-2 duration-300";

function typing(e) {
  const t = e.target;
  return t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName);
}

function Empty({ icon: Icon, title, text, children }) {
  return (
    <div className="px-5 py-12 text-center sm:py-16">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-muted">
        <Icon className="size-7 text-muted-foreground/60" />
      </div>

      <h3 className="text-sm font-bold">{title}</h3>

      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
        {text}
      </p>

      {children}
    </div>
  );
}

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>

      <div className="min-w-0">
        <h3 className="text-base font-bold tracking-tight">{title}</h3>

        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   RATING BREAKDOWN (bars click karke filter karti hain)
========================================================= */

function RatingBreakdown({ reviews, average, star, onStar }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });

  const distribution = [5, 4, 3, 2, 1].map((s) => ({
    star: s,
    count: reviews.filter((review) => Math.round(Number(review.rating)) === s)
      .length,
  }));

  return (
    <Card className="overflow-hidden py-0">
      <CardContent className="grid gap-5 p-4 sm:grid-cols-[180px_1fr] sm:items-center sm:p-6">
        <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-muted/40 p-5 text-center">
          <span
            aria-hidden
            className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-amber-400/15 blur-2xl"
          />
          <p className="relative font-heading text-5xl font-extrabold tabular-nums tracking-tight">
            {average.toFixed(1)}
          </p>

          <RatingStars
            rating={average}
            className="relative mt-2 justify-center"
            size="size-4"
          />

          <p className="relative mt-2 text-xs text-muted-foreground">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </p>
        </div>

        <ul ref={ref} className="space-y-1" aria-label="Rating breakdown">
          {distribution.map(({ star: s, count }, i) => {
            const percentage = (count / reviews.length) * 100;
            const on = star === s;

            return (
              <li key={s}>
                <button
                  type="button"
                  disabled={!count}
                  aria-pressed={on}
                  onClick={() => onStar(on ? 0 : s)}
                  className={cn(
                    "grid w-full grid-cols-[42px_minmax(0,1fr)_28px] items-center gap-2.5 rounded-lg px-1.5 py-1 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
                    on ? "bg-primary/10" : "enabled:hover:bg-muted/60",
                  )}
                >
                  <span className="text-xs font-medium text-muted-foreground">
                    {s} star
                  </span>

                  <span
                    className="h-2.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={Math.round(percentage)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <motion.span
                      className="block h-full origin-left rounded-full bg-amber-400"
                      style={{ width: `${percentage}%` }}
                      initial={reduce ? false : { scaleX: 0 }}
                      animate={inView || reduce ? { scaleX: 1 } : { scaleX: 0 }}
                      transition={{
                        duration: 0.6,
                        delay: i * 0.07,
                        ease: "easeOut",
                      }}
                    />
                  </span>

                  <span className="text-right text-xs tabular-nums text-muted-foreground">
                    {count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   REVIEWS
========================================================= */

function ReviewsPanel({ reviews = [] }) {
  const base = useBase();
  const [shown, setShown] = useState(PAGE);
  const [star, setStar] = useState(0);

  const filtered = useMemo(
    () =>
      star
        ? reviews.filter((r) => Math.round(Number(r.rating)) === star)
        : reviews,
    [reviews, star],
  );

  if (!reviews.length) {
    return (
      <Card className="border-dashed shadow-none py-0">
        <CardContent className="p-0">
          <Empty
            icon={MessageSquare}
            title="No reviews yet"
            text="Be the first to share your experience with this product."
          >
            <Link
              href={withBase(base, "/account/reviews")}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "mt-5 rounded-xl",
              )}
            >
              Write a review
            </Link>
          </Empty>
        </CardContent>
      </Card>
    );
  }

  const average =
    reviews.reduce((total, review) => total + Number(review.rating || 0), 0) /
    reviews.length;

  const pick = (s) => {
    setStar(s);
    setShown(PAGE);
  };

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Rating overview */}
      <RatingBreakdown
        reviews={reviews}
        average={average}
        star={star}
        onStar={pick}
      />

      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold tracking-tight">Customer reviews</h3>

          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            {star
              ? `${filtered.length} of ${reviews.length} reviews with ${star} star`
              : "Honest feedback from verified purchases"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {star ? (
            <button
              type="button"
              onClick={() => pick(0)}
              className="inline-flex items-center gap-1 rounded-full border bg-primary/10 px-3 py-1.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {star} star only <X className="size-3" />
              <span className="sr-only">Clear filter</span>
            </button>
          ) : null}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
            <BadgeCheck className="size-4" />
            Verified reviews
          </span>
        </div>
      </div>

      {/* Review cards */}
      <div className="flex w-full flex-col gap-3">
        {filtered.slice(0, shown).map((review, index) => (
          <Card
            key={review.id || index}
            style={{ animationDelay: `${Math.min(index, 5) * 50}ms` }}
            className="group relative w-full overflow-hidden py-0 transition-all animate-in fade-in-0 slide-in-from-bottom-2 duration-300 fill-mode-both hover:bg-muted/20 motion-safe:hover:-translate-y-0.5 hover:shadow-md"
          >
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-amber-400 transition-transform duration-300 group-hover:scale-x-100"
            />
            <CardContent className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <RatingStars
                  rating={Number(review.rating) || 0}
                  size="size-4"
                />

                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  <BadgeCheck className="size-3.5" />
                  Verified buyer
                </span>
              </div>

              {review.title && (
                <h4 className="break-words text-sm font-bold sm:text-base">
                  {review.title}
                </h4>
              )}

              {review.text && (
                <p className="whitespace-pre-line break-words text-sm leading-7 text-muted-foreground">
                  {review.text}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    aria-hidden
                    className="grid size-6 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary"
                  >
                    {String(review.authorName || "Customer")
                      .trim()
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                  {review.authorName || "Customer"}
                </span>

                {review.createdAt && (
                  <span className="text-xs text-muted-foreground">
                    {formatDate(review.createdAt)}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Load more */}
      {shown < filtered.length && (
        <div className="flex w-full justify-center pt-2">
          <Button
            type="button"
            variant="outline"
            className="group/more w-full gap-2 sm:w-auto"
            onClick={() => setShown((current) => current + PAGE)}
          >
            <ChevronDown className="size-4 transition-transform group-hover/more:translate-y-0.5" />
            Show more reviews ({filtered.length - shown} remaining)
          </Button>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SPECIFICATIONS (search + copy)
========================================================= */

function SpecRow({ k, value, index }) {
  const [copied, setCopied] = useState(false);
  const text = String(value ?? "—");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard block ho to chup chaap */
    }
  }

  return (
    <div
      className={cn(
        "group grid w-full gap-1.5 px-4 py-4 transition-colors hover:bg-primary/5 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-6 sm:px-6",
        index % 2 === 1 && "bg-muted/20",
      )}
    >
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:text-sm sm:normal-case sm:tracking-normal">
        {k}
      </dt>

      <dd className="flex min-w-0 items-start justify-between gap-2 text-sm font-medium leading-6">
        <span className="min-w-0 break-words">{text}</span>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${k}`}
          className="shrink-0 rounded-md p-1 text-muted-foreground opacity-0 outline-none transition-opacity hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
        >
          {copied ? (
            <Check className="size-4 text-emerald-500" />
          ) : (
            <Copy className="size-4" />
          )}
        </button>
      </dd>
    </div>
  );
}

function SpecsPanel({ specs }) {
  const [q, setQ] = useState("");

  if (!specs.length) {
    return (
      <Card className="w-full py-0">
        <CardContent className="p-0">
          <Empty
            icon={PackageOpen}
            title="Specifications coming soon"
            text="Product specifications haven't been added yet."
          />
        </CardContent>
      </Card>
    );
  }

  const needle = q.trim().toLowerCase();
  const rows = needle
    ? specs.filter(([k, v]) => `${k} ${v ?? ""}`.toLowerCase().includes(needle))
    : specs;

  return (
    <Card className="w-full overflow-hidden py-0">
      <CardContent className="p-0">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-4 sm:px-6">
          <SectionHeading
            icon={ClipboardList}
            title="Technical specifications"
            description={`${rows.length}${needle ? ` of ${specs.length}` : ""} product details`}
          />

          {specs.length > 6 && (
            <label className="relative block w-full sm:w-56">
              <span className="sr-only">Search specifications</span>
              <Search
                aria-hidden
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search specs"
                className="h-9 w-full rounded-lg border bg-background pl-8 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          )}
        </div>

        {/* Specifications list */}
        {rows.length ? (
          <dl className="w-full divide-y">
            {rows.map(([key, value], index) => (
              <SpecRow key={key} k={key} value={value} index={index} />
            ))}
          </dl>
        ) : (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">
            No spec matches “{q}”.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/* =========================================================
   ABOUT PRODUCT
========================================================= */

function AboutPanel({ product, description }) {
  const highlights = Array.isArray(product.highlights)
    ? product.highlights
    : [];

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Product description */}
      <Card className="w-full py-0">
        <CardContent className="space-y-4 p-4 sm:p-6">
          <SectionHeading
            icon={Info}
            title="About this product"
            description="Everything you need to know"
          />

          {description ? (
            <p className="whitespace-pre-line break-words text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              {description}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              No description has been added yet.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Highlights */}
      {highlights.length > 0 && (
        <Card className="w-full py-0">
          <CardContent className="space-y-4 p-4 sm:p-6">
            <SectionHeading
              icon={BadgeCheck}
              title="Product highlights"
              description="Key features at a glance"
            />

            <ul className="grid gap-3 sm:grid-cols-2">
              {highlights.map((highlight, index) => (
                <li
                  key={`${highlight}-${index}`}
                  style={{ animationDelay: `${Math.min(index, 7) * 45}ms` }}
                  className="group/h flex items-start gap-3 rounded-xl border bg-muted/20 p-3 text-sm leading-6 transition-all animate-in fade-in-0 slide-in-from-bottom-2 duration-300 fill-mode-both hover:border-primary/40 hover:bg-primary/5 motion-safe:hover:-translate-y-0.5"
                >
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-primary transition-transform group-hover/h:scale-110" />
                  <span className="break-words">{highlight}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Warranty */}
      {product.warranty && (
        <Card className="w-full py-0">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start gap-3 rounded-xl border border-primary/10 bg-primary/5 p-4">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

              <div className="min-w-0">
                <p className="text-sm font-bold">Warranty & protection</p>

                <p className="mt-1 break-words text-sm leading-6 text-muted-foreground">
                  {product.warranty}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* =========================================================
   MAIN PRODUCT DETAILS TABS
========================================================= */

export function ProductDetailsTabs({ product, reviews = [] }) {
  const reduce = useReducedMotion();

  const specs =
    product.specs &&
    typeof product.specs === "object" &&
    !Array.isArray(product.specs)
      ? Object.entries(product.specs)
      : [];

  const description = product.description || product.summary || "";

  const tabs = [
    {
      value: "specs",
      label: "Specifications",
      short: "Specs",
      icon: ClipboardList,
      key: "s",
    },
    { value: "about", label: "About", short: "About", icon: Info, key: "a" },
    {
      value: "reviews",
      label: "Reviews",
      short: "Reviews",
      count: reviews.length,
      icon: Star,
      key: "r",
    },
  ];

  const [tab, setTab] = useState(specs.length > 0 ? "specs" : "about");

  // Shortcuts: S specs, A about, R reviews (typing ke waqt band).
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
      const hit = tabs.find((t) => t.key === e.key.toLowerCase());
      if (hit) setTab(hit.value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      id="product-details"
      aria-label="Product details"
      className="mt-10 w-full scroll-mt-24 sm:mt-14"
    >
      {/* IMPORTANT: FLEX-COL FOR VERTICAL LAYOUT */}
      <Tabs
        value={tab}
        onValueChange={setTab}
        className="flex w-full flex-col items-stretch gap-0"
      >
        {/* ================= TOP TABS ================= */}
        <TabsList className="flex h-auto w-full items-center justify-start gap-1 overflow-x-auto rounded-2xl border bg-card p-1.5 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-fit">
          {tabs.map(({ value, label, short, count, icon: Icon, key }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="group relative flex min-h-11 flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-3 text-xs sm:flex-none sm:px-5 sm:text-sm"
            >
              {tab === value && (
                <motion.span
                  layoutId="details-pill"
                  aria-hidden
                  className="absolute inset-x-2 -bottom-0.5 h-0.5 rounded-full bg-primary"
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 34 }
                  }
                />
              )}
              <Icon className="size-4 shrink-0" />

              <span className="whitespace-nowrap sm:hidden">{short}</span>
              <span className="hidden whitespace-nowrap sm:inline">
                {label}
              </span>

              {count !== undefined && (
                <span className="rounded-full bg-foreground/10 px-1.5 text-[10px] leading-5 tabular-nums group-data-[state=active]:bg-background/20 sm:text-xs">
                  {count}
                </span>
              )}

              <kbd className="hidden rounded border bg-background/60 px-1 text-[10px] uppercase text-muted-foreground lg:inline">
                {key}
              </kbd>
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ================= CONTENT BELOW TABS ================= */}
        <div className="mt-4 block w-full min-w-0">
          <TabsContent
            value="specs"
            className="m-0 block w-full space-y-0 outline-none"
          >
            <div className={PANEL}>
              <SpecsPanel specs={specs} />
            </div>
          </TabsContent>

          <TabsContent
            value="about"
            className="m-0 block w-full space-y-0 outline-none"
          >
            <div className={PANEL}>
              <AboutPanel product={product} description={description} />
            </div>
          </TabsContent>

          <TabsContent
            value="reviews"
            className="m-0 block w-full space-y-0 outline-none"
          >
            <div className={PANEL}>
              <ReviewsPanel reviews={reviews} />
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </section>
  );
}
