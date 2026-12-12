"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Clock, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PostCard } from "@/components/blog/post-card";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

function typing(e) {
  const t = e.target;
  return t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName);
}

// Search + category filter + pehla article bara (featured). Shortcuts: / search, Esc search saaf.
export function BlogList({ posts }) {
  const base = useBase();
  const reduce = useReducedMotion();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const input = useRef(null);

  const cats = useMemo(() => {
    const m = new Map();
    posts.forEach((p) => p.category && m.set(p.category, (m.get(p.category) ?? 0) + 1));
    return [...m.entries()];
  }, [posts]);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return posts.filter(
      (p) =>
        (cat === "all" || p.category === cat) &&
        (!n || `${p.title} ${p.excerpt ?? ""} ${p.category ?? ""}`.toLowerCase().includes(n)),
    );
  }, [posts, q, cat]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "/" && !typing(e)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtering = q.trim() !== "" || cat !== "all";
  const featured = !filtering ? list[0] : null;
  const rest = featured ? list.slice(1) : list;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block w-full sm:w-72">
          <span className="sr-only">Search articles</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && (setQ(""), e.currentTarget.blur())}
            placeholder="Search articles"
            className="h-10 w-full rounded-xl border bg-background pl-9 pr-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {q ? (
            <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border bg-muted px-1.5 text-[10px] text-muted-foreground sm:block">/</kbd>
          )}
        </label>

        <div role="tablist" aria-label="Filter by category" className="flex flex-wrap gap-1.5">
          {[["all", "All", posts.length], ...cats.map(([c, n]) => [c, c, n])].map(([id, label, n]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={cat === id}
              onClick={() => setCat(id)}
              className={cn(
                "relative rounded-full border px-3 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                cat === id ? "border-transparent text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {cat === id && (
                <motion.span layoutId="blog-cat" className="absolute inset-0 rounded-full bg-primary" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span className="relative">{label} <span className="tabular-nums opacity-70">{n}</span></span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">
        {filtering ? `${list.length} of ${posts.length} articles` : `${posts.length} article${posts.length === 1 ? "" : "s"}`}
      </p>

      {featured && (
        <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="mt-6">
          <Tilt3D className="rounded-3xl" max={3}>
            <Link
              href={withBase(base, `/blog/${featured.slug}`)}
              className="group/f relative block overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/15 via-card to-card p-6 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-10"
            >
              <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary/15 blur-3xl" />
              <div className="relative flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <Badge>Latest</Badge>
                {featured.category && <Badge variant="secondary">{featured.category}</Badge>}
                {featured.date && <span>{formatDate(featured.date)}</span>}
                {featured.readTime && <span className="flex items-center gap-1"><Clock className="size-4" aria-hidden="true" /> {featured.readTime} min read</span>}
              </div>
              <h2 className="relative mt-4 max-w-3xl font-heading text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-bottom bg-no-repeat transition-[background-size] duration-500 group-hover/f:bg-[length:100%_2px]">{featured.title}</span>
              </h2>
              {featured.excerpt && <p className="relative mt-3 max-w-2xl text-muted-foreground sm:text-lg">{featured.excerpt}</p>}
              <span className="relative mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Read the article <ArrowRight className="size-4 transition-transform duration-300 group-hover/f:translate-x-1.5" aria-hidden="true" />
              </span>
            </Link>
          </Tilt3D>
        </motion.div>
      )}

      {rest.length > 0 && (
        <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {rest.map((post, i) => (
              <motion.li
                key={post.slug}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35, delay: Math.min(i, 6) * 0.04 }}
                className="min-w-0"
              >
                <PostCard post={post} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {!list.length && (
        <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-dashed p-8 text-center">
          <p className="font-semibold">No articles match</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different word or category.</p>
          <button type="button" onClick={() => { setQ(""); setCat("all"); }} className="mt-4 rounded-full border px-4 py-1.5 text-sm font-medium hover:bg-muted">Show all articles</button>
        </div>
      )}
    </div>
  );
}
