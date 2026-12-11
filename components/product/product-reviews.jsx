"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Star, X } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

const PAGE = 6;
const SORTS = [
  { id: "new", label: "Newest" },
  { id: "high", label: "Highest" },
  { id: "low", label: "Lowest" },
];

function time(v) {
  const t = v ? new Date(v?.toDate ? v.toDate() : v).getTime() : 0;
  return Number.isFinite(t) ? t : 0;
}

function Stars({ value, size = "size-4" }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }, (_, n) => (
        <Star
          key={n}
          className={cn(
            size,
            n < Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/40",
          )}
        />
      ))}
    </span>
  );
}

export function ProductReviews({ reviews }) {
  const reduce = useReducedMotion();
  const [star, setStar] = useState(0); // 0 = sab
  const [sort, setSort] = useState("new");
  const [limit, setLimit] = useState(PAGE);

  const list = reviews ?? [];
  const avg = list.length
    ? list.reduce((n, r) => n + r.rating, 0) / list.length
    : 0;
  const counts = useMemo(() => {
    const c = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    list.forEach((r) => {
      if (c[r.rating] != null) c[r.rating] += 1;
    });
    return c;
  }, [list]);

  const shown = useMemo(() => {
    const f = star ? list.filter((r) => r.rating === star) : [...list];
    if (sort === "high") f.sort((a, b) => b.rating - a.rating);
    else if (sort === "low") f.sort((a, b) => a.rating - b.rating);
    else f.sort((a, b) => time(b.createdAt) - time(a.createdAt));
    return f;
  }, [list, star, sort]);

  // Shortcuts: 1-5 us star ka filter (dobara dabao to hat jata hai), 0 sab dikhata hai.
  useEffect(() => {
    if (!list.length) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName))
        return;
      if (e.key === "0") {
        setStar(0);
        setLimit(PAGE);
      } else if (/^[1-5]$/.test(e.key)) {
        setStar((s) => (s === Number(e.key) ? 0 : Number(e.key)));
        setLimit(PAGE);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [list.length]);

  if (!list.length) return null;

  const visible = shown.slice(0, limit);

  return (
    <section className="mt-24" aria-labelledby="reviews-heading">
      <SectionHeading
        id="reviews-heading"
        eyebrow="Verified buyers"
        title={`Customer reviews (${avg.toFixed(1)}/5 from ${list.length})`}
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Summary */}
        <motion.aside
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.45 }}
          className="h-fit rounded-2xl border bg-card p-5 lg:sticky lg:top-24"
        >
          <div className="flex items-end gap-3">
            <p className="text-5xl font-bold tabular-nums leading-none">
              {avg.toFixed(1)}
            </p>
            <div className="pb-1">
              <Stars value={avg} size="size-5" />
              <p className="mt-1 text-xs text-muted-foreground">
                {list.length} review{list.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <ul className="mt-5 space-y-1.5">
            {[5, 4, 3, 2, 1].map((n, i) => {
              const pct = (counts[n] / list.length) * 100;
              const on = star === n;
              return (
                <li key={n}>
                  <button
                    type="button"
                    onClick={() => {
                      setStar(on ? 0 : n);
                      setLimit(PAGE);
                    }}
                    aria-pressed={on}
                    disabled={!counts[n]}
                    className={cn(
                      "group/bar flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
                      on ? "bg-primary/10" : "enabled:hover:bg-muted",
                    )}
                  >
                    <span className="flex w-7 items-center gap-0.5 font-medium tabular-nums">
                      {n}
                      <Star
                        className="size-3 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <motion.span
                        className="block h-full origin-left rounded-full bg-amber-400"
                        style={{ width: `${pct}%` }}
                        initial={reduce ? false : { scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true }}
                        transition={{
                          duration: 0.6,
                          delay: 0.1 + i * 0.07,
                          ease: "easeOut",
                        }}
                      />
                    </span>
                    <span className="w-6 text-right tabular-nums text-muted-foreground">
                      {counts[n]}
                    </span>
                    <kbd className="hidden rounded border bg-background px-1 text-[10px] text-muted-foreground sm:inline">
                      {n}
                    </kbd>
                  </button>
                </li>
              );
            })}
          </ul>
        </motion.aside>

        {/* List */}
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Sort reviews"
              className="flex rounded-lg border bg-muted/40 p-0.5"
            >
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={sort === s.id}
                  onClick={() => setSort(s.id)}
                  className={cn(
                    "relative rounded-md px-3 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    sort === s.id
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {sort === s.id && (
                    <motion.span
                      layoutId="rev-sort"
                      className="absolute inset-0 rounded-md bg-background shadow-sm"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </button>
              ))}
            </div>
            <AnimatePresence>
              {star ? (
                <motion.button
                  key="chip"
                  type="button"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => {
                    setStar(0);
                    setLimit(PAGE);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border bg-primary/10 px-3 py-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {star} star only <X className="size-3" aria-hidden="true" />
                  <span className="sr-only">Clear filter</span>
                </motion.button>
              ) : null}
            </AnimatePresence>
            <p
              className="ml-auto text-xs text-muted-foreground"
              aria-live="polite"
            >
              Showing {visible.length} of {shown.length}
            </p>
          </div>

          <ul className="grid gap-4 md:grid-cols-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((r, i) => (
                <motion.li
                  key={`${r.authorName ?? ""}-${r.title ?? ""}-${r.createdAt ?? ""}-${i}`}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, delay: Math.min(i, 5) * 0.04 }}
                  className="group relative overflow-hidden rounded-xl border bg-card p-4 transition-shadow hover:shadow-md"
                >
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-amber-400 transition-transform duration-300 group-hover:scale-x-100"
                  />
                  <p
                    className="flex items-center gap-2 text-sm font-semibold"
                    aria-label={`${r.rating} out of 5`}
                  >
                    <Stars value={r.rating} />
                  </p>
                  <p className="mt-2 font-semibold">{r.title}</p>
                  <p className="text-sm text-muted-foreground">{r.text}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span
                      aria-hidden
                      className="grid size-6 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary"
                    >
                      {String(r.authorName ?? "?")
                        .trim()
                        .charAt(0)
                        .toUpperCase() || "?"}
                    </span>
                    <p className="text-xs text-muted-foreground">
                      {r.authorName}
                      {r.createdAt ? ` · ${formatDate(r.createdAt)}` : ""}
                    </p>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {!shown.length && (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No reviews with this rating. Press 0 to see all.
            </p>
          )}

          {shown.length > limit && (
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => setLimit((l) => l + PAGE)}
                className="group/more inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                Show more reviews
                <ChevronDown
                  className="size-4 transition-transform group-hover/more:translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
