"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/shared/base-link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Copy, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils/format";
import { listMyWarranties } from "@/services/firebase/account";

const VARIANT = { active: "mint", expired: "secondary", void: "outline" };
const FILTERS = [
  ["all", "All"],
  ["active", "Active"],
  ["expired", "Expired"],
  ["void", "Void"],
];
const DAY = 86_400_000;

function isTyping(el) {
  if (!el) return false;
  const t = el.tagName;
  return (
    t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable
  );
}

function Kbd({ children }) {
  return (
    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
      {children}
    </kbd>
  );
}

// Asli dates se: kitna waqt guzar chuka aur kitne din baqi (sirf jab dono dates maujood hon).
function timeLeft(w, now) {
  const s = w.startAt ? Date.parse(w.startAt) : NaN;
  const e = w.endsAt ? Date.parse(w.endsAt) : NaN;
  if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return null;
  const used = Math.min(1, Math.max(0, (now - s) / (e - s)));
  return { used, days: Math.ceil((e - now) / DAY) };
}

function CopyImei({ imei }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(String(imei));
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error("Could not copy. Select the number and copy it manually.");
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy IMEI ${imei}`}
      className="group/cp inline-flex items-center gap-1.5 rounded-md font-mono text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="relative">
        IMEI {imei}
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/cp:scale-x-100"
        />
      </span>
      {done ? (
        <Check className="size-3.5 text-primary" />
      ) : (
        <Copy className="size-3.5 transition-transform duration-300 group-hover/cp:scale-110" />
      )}
    </button>
  );
}

function WarrantyCard({ w, now, index }) {
  const reduce = useReducedMotion();
  const t = w.status === "active" ? timeLeft(w, now) : null;
  const soon = t && t.days <= 30 && t.days >= 0;
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index, 6) * 0.05,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="h-full"
    >
      <Tilt3D className="rounded-xl" max={5}>
        <Card
          className={cn(
            "group/w h-full transition-colors",
            w.status === "active"
              ? "hover:border-primary/50"
              : "opacity-90 hover:border-border",
          )}
        >
          <CardHeader>
            <CardTitle className="flex items-start justify-between gap-2 text-base">
              <span className="flex min-w-0 items-start gap-2.5">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-lg transition-transform duration-300 group-hover/w:-rotate-6 group-hover/w:scale-110",
                    w.status === "active"
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground",
                  )}
                  style={{ transform: "translateZ(24px)" }}
                >
                  <ShieldCheck className="size-4" />
                </span>
                <span className="min-w-0 break-words">{w.productName}</span>
              </span>
              <Badge variant={VARIANT[w.status]}>{w.status}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <CopyImei imei={w.imei} />
            <p>
              Valid from {w.startAt ? formatDate(w.startAt) : "-"} to{" "}
              <span className="font-semibold">
                {w.endsAt ? formatDate(w.endsAt) : "-"}
              </span>
            </p>
            {t && (
              <div className="space-y-1">
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-label="Warranty time used"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(t.used * 100)}
                >
                  <motion.div
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: `${Math.round(t.used * 100)}%` }}
                    transition={{
                      duration: 0.9,
                      delay: 0.2,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={cn(
                      "h-full rounded-full",
                      soon ? "bg-amber-500" : "bg-primary",
                    )}
                  />
                </div>
                <p
                  className={cn(
                    "text-xs font-medium",
                    soon
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground",
                  )}
                >
                  {t.days > 1
                    ? `${t.days} days left`
                    : t.days === 1
                      ? "1 day left"
                      : t.days === 0
                        ? "Ends today"
                        : "Ended"}
                  {soon && t.days > 0 ? " · ending soon" : ""}
                </p>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Order {w.orderReference}
            </p>
            {w.status === "active" && (
              <Link
                href={`/account/repairs?imei=${w.imei}&model=${encodeURIComponent(w.productName)}`}
                className="group/rp inline-flex items-center gap-1 pt-2 text-xs font-semibold text-primary"
              >
                <span className="relative">
                  Book a warranty repair
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/rp:scale-x-100"
                  />
                </span>
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover/rp:translate-x-1" />
              </Link>
            )}
          </CardContent>
        </Card>
      </Tilt3D>
    </motion.div>
  );
}

export function WarrantyClient() {
  const { user } = useAuth();
  const reduce = useReducedMotion();
  const { status, data } = useOwnData(
    () => listMyWarranties(user.uid),
    [user.uid],
  );
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [now] = useState(() => Date.now());
  const searchRef = useRef(null);

  // "/" se search.
  useEffect(() => {
    function onKey(e) {
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isTyping(e.target)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const list = useMemo(
    () => (status === "ready" && Array.isArray(data) ? data : []),
    [status, data],
  );
  const counts = useMemo(() => {
    const c = { all: list.length, active: 0, expired: 0, void: 0 };
    for (const w of list) if (c[w.status] !== undefined) c[w.status] += 1;
    return c;
  }, [list]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return list.filter(
      (w) =>
        (filter === "all" || w.status === filter) &&
        (!needle ||
          [w.productName, w.imei, w.orderReference].some((s) =>
            String(s ?? "")
              .toLowerCase()
              .includes(needle),
          )),
    );
  }, [list, filter, q]);

  if (status === "loading") return <LoadingList />;
  if (status === "error") return <LoadError />;
  if (data.length === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="No warranties yet"
        description="Your warranty starts once the shop registers your device's IMEI after you buy it."
        href="/shop"
        actionLabel="Browse products"
      />
    );
  }
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <label htmlFor="wr-search" className="sr-only">
            Search warranties
          </label>
          <Input
            ref={searchRef}
            id="wr-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setQ("");
                e.currentTarget.blur();
              }
            }}
            placeholder="Search by product, IMEI or order"
            className="pl-9 pr-10"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
            <Kbd>/</Kbd>
          </span>
        </div>
        <div
          role="tablist"
          aria-label="Filter warranties"
          className="flex flex-wrap gap-1.5"
        >
          {FILTERS.map(([id, label]) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(id)}
                className={cn(
                  "group/f relative isolate rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId={reduce ? undefined : "wr-filter-pill"}
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-primary"
                  />
                )}
                <span className="relative">
                  {label}{" "}
                  <span className="tabular-nums opacity-80">{counts[id]}</span>
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/f:scale-x-100"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No warranties match.{" "}
          <button
            type="button"
            onClick={() => {
              setQ("");
              setFilter("all");
            }}
            className="group/cl font-semibold text-primary"
          >
            <span className="relative">
              Clear filters
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/cl:scale-x-100"
              />
            </span>
          </button>
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.map((w, i) => (
            <li key={w.id}>
              <WarrantyCard w={w} now={now} index={i} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
