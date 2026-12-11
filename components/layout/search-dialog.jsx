"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Search, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useBase } from "@/providers/tenant-provider";
import {
  useCatalogProducts,
  useCategories,
} from "@/providers/catalog-provider";
import { withBase } from "@/lib/tenant/path-mode";

const SUGGESTIONS = [
  "iPhone",
  "Samsung",
  "Xiaomi",
  "Power bank",
  "Refurbished",
];
const RECENT_KEY = "zm:recent-searches";
const MAX_RECENT = 5;

// localStorage kabhi bhi fail ho sakta hai (private mode, quota): hamesha try/catch.
function readRecent() {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v)
      ? v.filter((x) => typeof x === "string").slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}
function writeRecent(list) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function SearchDialog() {
  const router = useRouter();
  const base = useBase();
  const products = useCatalogProducts() ?? [];
  const categories = useCategories() ?? [];
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState([]);

  // "/" shortcut (StoreExtras) yahan se dialog kholta hai.
  useEffect(() => {
    const openIt = () => setOpen(true);
    window.addEventListener("zm:search", openIt);
    return () => window.removeEventListener("zm:search", openIt);
  }, []);

  // Ctrl/Cmd + K bhi dialog kholta/band karta hai.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setRecent(readRecent());
      setActive(-1);
    }
  }, [open]);

  function go(term) {
    const q = term.trim();
    setOpen(false);
    if (q) {
      const next = [
        q,
        ...recent.filter((r) => r.toLowerCase() !== q.toLowerCase()),
      ].slice(0, MAX_RECENT);
      setRecent(next);
      writeRecent(next);
    }
    router.push(
      withBase(base, q ? `/shop?q=${encodeURIComponent(q)}` : "/shop"),
    );
  }

  function goCategory(slug) {
    setOpen(false);
    router.push(withBase(base, `/categories/${slug}`));
  }

  const q = query.trim();
  const items = useMemo(() => {
    if (!q) return [];
    const lq = q.toLowerCase();
    const out = [{ id: "q", kind: "query", label: q }];
    const seen = new Set();
    for (const p of products) {
      const name = p?.name;
      if (!name || seen.has(name) || !name.toLowerCase().includes(lq)) continue;
      seen.add(name);
      out.push({ id: `p${out.length}`, kind: "product", label: name });
      if (out.length >= 6) break;
    }
    categories
      .filter((c) => c?.slug && c?.name?.toLowerCase().includes(lq))
      .slice(0, 2)
      .forEach((c) =>
        out.push({
          id: `c-${c.slug}`,
          kind: "category",
          label: c.name,
          slug: c.slug,
        }),
      );
    return out;
  }, [q, products, categories]);

  function select(item) {
    if (item.kind === "category") goCategory(item.slug);
    else go(item.label);
  }

  function onInputKeyDown(e) {
    if (!items.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label="Search"
        aria-keyshortcuts="/ Control+K"
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "size-11 sm:size-9 xl:w-auto xl:gap-2 xl:border xl:bg-muted/40 xl:px-3 xl:text-muted-foreground",
        )}
      >
        <Search className="size-[18px]" aria-hidden="true" />
        <span className="hidden text-sm font-medium xl:inline">Search</span>
        <kbd
          className="hidden rounded border bg-background px-1.5 text-[10px] font-medium xl:inline"
          aria-hidden="true"
        >
          /
        </kbd>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Search products</DialogTitle>
          <DialogDescription>
            Find phones, tablets and accessories by name or brand.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (active >= 0 && items[active]) select(items[active]);
            else go(query);
          }}
          className="flex gap-2"
          role="search"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(-1);
              }}
              onKeyDown={onInputKeyDown}
              placeholder="Search e.g. Galaxy S25"
              aria-label="Search products"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={items.length > 0}
              aria-controls={listId}
              aria-activedescendant={
                active >= 0 ? `${listId}-${active}` : undefined
              }
              autoComplete="off"
              className="min-h-11 rounded-xl px-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActive(-1);
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <Button type="submit" className="min-h-11 rounded-xl">
            Search
          </Button>
        </form>

        {items.length > 0 ? (
          <ul
            id={listId}
            role="listbox"
            aria-label="Suggestions"
            className="-mx-1 max-h-64 space-y-0.5 overflow-y-auto"
          >
            {items.map((item, i) => (
              <li
                key={item.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()} // input ka focus na jaye
                onClick={() => select(item)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm",
                  i === active ? "bg-muted" : "hover:bg-muted/60",
                )}
              >
                <Search
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate">
                  {item.kind === "query" ? (
                    <>
                      Search for{" "}
                      <span className="font-semibold">
                        &ldquo;{item.label}&rdquo;
                      </span>
                    </>
                  ) : (
                    item.label
                  )}
                </span>
                {item.kind === "category" && (
                  <span className="shrink-0 rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
                    Category
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-4">
            {recent.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Recent searches
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRecent([]);
                      writeRecent([]);
                    }}
                    className="rounded text-xs font-semibold text-primary hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    Clear
                  </button>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {recent.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => go(s)}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <Clock
                          className="size-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">
                Popular searches
              </p>
              <ul className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => go(s)}
                      className="rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <Link
          href={withBase(base, "/shop")}
          onClick={() => setOpen(false)}
          className="inline-block text-sm font-semibold text-primary hover:underline"
        >
          Browse the full shop
        </Link>
      </DialogContent>
    </Dialog>
  );
}
