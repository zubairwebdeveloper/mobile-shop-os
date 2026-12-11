"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowUpDown,
  BadgeCheck,
  Check,
  ChevronDown,
  Copy,
  MessageCircle,
  Package,
  Phone,
  Search,
  Send,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { tradeInOfferAction, tradeInStatusAction } from "@/app/admin/support-actions";
import { TRADEIN_LABELS, canTradeInTransition } from "@/lib/shop/tradein-status";
import { formatDate, formatPrice } from "@/lib/utils/format";

/* ───────────────────────── helpers ───────────────────────── */

const STATUS_STYLES = {
  offered: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  completed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  rejected: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  cancelled: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
};

const CONDITION_STYLES = {
  excellent: "text-emerald-600 dark:text-emerald-400",
  good: "text-sky-600 dark:text-sky-400",
  fair: "text-amber-600 dark:text-amber-400",
  poor: "text-red-600 dark:text-red-400",
};

const QUICK_PERCENTS = [60, 70, 80, 90];

function whatsappLink(phone, text) {
  let digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function conditionText(c) {
  return String(c ?? "").replace(/_/g, " ");
}

/* ───────────────── animated action button ─────────────────
   Hover: lift + scale, shine sweep. Press: squeeze.
   Plain wrapper (no asChild), works with every shadcn Button variant. */

function ActionButton({ children, className = "", reduce, ...props }) {
  return (
    <motion.span
      className="inline-flex"
      whileHover={reduce ? undefined : { y: -2, scale: 1.04 }}
      whileTap={reduce ? undefined : { scale: 0.94, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
    >
      <Button
        {...props}
        className={`group/btn relative overflow-hidden shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/25 ${className}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-[400%]"
        />
        <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
      </Button>
    </motion.span>
  );
}

/* ───────────────────── 3D tilt wrapper ───────────────────── */

function Tilt({ children, disabled }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 20 });
  const sy = useSpring(y, { stiffness: 220, damping: 20 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [6, -6]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-7, 7]);
  const glareX = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const glareY = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.14), transparent 55%)`;
  const [hovered, setHovered] = useState(false);

  function onMove(e) {
    if (disabled || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  }

  function reset() {
    x.set(0);
    y.set(0);
    setHovered(false);
  }

  if (disabled) return <div>{children}</div>;

  return (
    <div style={{ perspective: 1100 }} onPointerMove={onMove} onPointerEnter={() => setHovered(true)} onPointerLeave={reset}>
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        animate={{ scale: hovered ? 1.015 : 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="relative rounded-xl will-change-transform"
      >
        {children}
        <motion.div
          aria-hidden="true"
          style={{ background: glare, opacity: hovered ? 1 : 0 }}
          className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
        />
      </motion.div>
    </div>
  );
}

/* ─────────────────────────── row ─────────────────────────── */

function Row({ t, editable, reduce }) {
  const router = useRouter();
  const [offer, setOffer] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [locked, setLocked] = useState(false); // stop tilt while typing

  async function run(fn, input, ok) {
    setBusy(true);
    const res = await fn(input);
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(ok);
    setOffer("");
    setNote("");
    router.refresh();
  }

  async function copyRef() {
    try {
      await navigator.clipboard.writeText(t.reference);
      setCopied(true);
      toast.success("Reference copied.");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Copy failed.");
    }
  }

  const can = (to) => canTradeInTransition(t.statusKey, to, "staff");
  const canOffer = can("offered");
  const offerNum = Number(offer) || 0;
  const diff = t.expectedPrice != null && offerNum ? offerNum - t.expectedPrice : null;
  const statusClass = STATUS_STYLES[t.statusKey] ?? "";
  const condKey = String(t.condition ?? "").toLowerCase();

  return (
    <Tilt disabled={reduce || locked || busy}>
      <Card className="overflow-hidden border-border/60 bg-card/80 shadow-sm backdrop-blur transition-shadow hover:shadow-xl">
        <CardHeader className="space-y-2" style={{ transform: reduce ? undefined : "translateZ(26px)" }}>
          <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
            <span className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <Smartphone className="size-4" />
              </span>
              <span>
                {t.brand} {t.model}
                {t.storage ? ` ${t.storage}GB` : ""}
              </span>
            </span>
            <Badge variant="outline" className={statusClass}>
              {TRADEIN_LABELS[t.statusKey] ?? t.statusKey}
            </Badge>
          </CardTitle>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={copyRef}
              className="inline-flex items-center gap-1 rounded px-1 font-mono transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`Copy reference ${t.reference}`}
            >
              {copied ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
              {t.reference}
            </button>
            <span>{t.createdAt ? formatDate(t.createdAt) : ""}</span>
            <a href={`tel:${t.phone}`} className="inline-flex items-center gap-1 hover:text-foreground">
              <Phone className="size-3" />
              {t.phone}
            </a>
            <a
              href={whatsappLink(t.phone, `Assalam o Alaikum! Zubair Mobile trade-in ${t.reference} (${t.brand} ${t.model}) ke baare mein.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400"
            >
              <MessageCircle className="size-3" />
              WhatsApp
            </a>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 text-sm">
          {/* summary chips */}
          <div className="flex flex-wrap gap-2" style={{ transform: reduce ? undefined : "translateZ(16px)" }}>
            <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs">
              Condition:
              <b className={`capitalize ${CONDITION_STYLES[condKey] ?? ""}`}>{conditionText(t.condition)}</b>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs">
              <Package className="size-3" />
              Box: {t.hasBox ? "Yes" : "No"}
            </span>
            {t.expectedPrice != null && (
              <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs">
                Expects <b>{formatPrice(t.expectedPrice)}</b>
              </span>
            )}
            {t.offer != null && (
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs text-primary">
                <BadgeCheck className="size-3" />
                Offer <b>{formatPrice(t.offer)}</b>
              </span>
            )}
          </div>

          {/* expandable details */}
          {(t.imei || t.notes) && (
            <div>
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                Details
                <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 space-y-1 rounded-lg bg-muted/50 p-3 text-xs">
                      {t.imei && (
                        <p>
                          IMEI: <span className="font-mono">{t.imei}</span>
                        </p>
                      )}
                      {t.notes && <p className="text-muted-foreground">{t.notes}</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* actions */}
          {editable && (
            <div
              className="space-y-3 border-t pt-3"
              onFocusCapture={() => setLocked(true)}
              onBlurCapture={() => setLocked(false)}
            >
              {canOffer && (
                <>
                  <div className="flex flex-wrap items-end gap-2">
                    <div>
                      <label htmlFor={`of-${t.id}`} className="text-xs font-semibold">
                        Offer (Rs.)
                      </label>
                      <Input
                        id={`of-${t.id}`}
                        inputMode="numeric"
                        className="w-32"
                        value={offer}
                        onChange={(e) => setOffer(e.target.value.replace(/\D/g, ""))}
                        disabled={busy}
                      />
                    </div>
                    <div className="min-w-[140px] flex-1">
                      <label htmlFor={`nt-${t.id}`} className="text-xs font-semibold">
                        Note
                      </label>
                      <Input id={`nt-${t.id}`} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} disabled={busy} />
                    </div>
                    <ActionButton
                      reduce={reduce}
                      type="button"
                      size="sm"
                      disabled={busy || !offer}
                      onClick={() => run(tradeInOfferAction, { tradeInId: t.id, offer: Number(offer), note }, "Offer sent.")}
                    >
                      <Send className="size-3.5" />
                      {busy ? "Sending…" : "Send offer"}
                    </ActionButton>
                  </div>

                  {/* quick offers from expected price */}
                  {t.expectedPrice != null && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Sparkles className="size-3.5 text-primary" />
                      {QUICK_PERCENTS.map((p) => {
                        const val = Math.round((t.expectedPrice * p) / 100);
                        return (
                          <motion.button
                            key={p}
                            type="button"
                            disabled={busy}
                            onClick={() => setOffer(String(val))}
                            whileHover={reduce ? undefined : { y: -2, scale: 1.06 }}
                            whileTap={reduce ? undefined : { scale: 0.92 }}
                            className="rounded-full border px-2.5 py-1 text-xs font-medium transition-colors hover:border-primary hover:bg-primary/10 disabled:opacity-50"
                          >
                            {p}% · {formatPrice(val)}
                          </motion.button>
                        );
                      })}
                      {diff != null && (
                        <span className={`ml-1 text-xs font-semibold ${diff <= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                          {diff === 0 ? "Matches expectation" : `${diff > 0 ? "+" : "−"}${formatPrice(Math.abs(diff))} vs expected`}
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-wrap gap-2">
                {["rejected", "completed", "cancelled"].filter(can).map((to) => (
                  <ActionButton
                    key={to}
                    reduce={reduce}
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => run(tradeInStatusAction, { tradeInId: t.id, status: to, note }, `Marked ${TRADEIN_LABELS[to]}.`)}
                  >
                    {TRADEIN_LABELS[to]}
                  </ActionButton>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </Tilt>
  );
}

/* ─────────────────────────── list ─────────────────────────── */

export function TradeInsAdminClient({ items, editable }) {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");

  const counts = useMemo(() => {
    const c = {};
    for (const t of items) c[t.statusKey] = (c[t.statusKey] ?? 0) + 1;
    return c;
  }, [items]);

  const statusKeys = Object.keys(counts);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items.filter((t) => {
      if (status !== "all" && t.statusKey !== status) return false;
      if (!q) return true;
      return [t.brand, t.model, t.reference, t.phone, t.imei].some((v) => String(v ?? "").toLowerCase().includes(q));
    });
    list = [...list].sort((a, b) => {
      if (sort === "expected") return (b.expectedPrice ?? 0) - (a.expectedPrice ?? 0);
      if (sort === "oldest") return new Date(a.createdAt ?? 0) - new Date(b.createdAt ?? 0);
      return new Date(b.createdAt ?? 0) - new Date(a.createdAt ?? 0);
    });
    return list;
  }, [items, query, status, sort]);

  if (items.length === 0) {
    return (
      <div className="grid place-items-center rounded-xl border border-dashed py-14 text-center">
        <Smartphone className="mb-2 size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No trade-in requests yet.</p>
      </div>
    );
  }

  const SORTS = [
    { key: "newest", label: "Newest" },
    { key: "oldest", label: "Oldest" },
    { key: "expected", label: "Highest expected" },
  ];

  return (
    <div className="space-y-5">
      {/* stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[{ key: "all", label: "Total", value: items.length }, ...statusKeys.slice(0, 3).map((k) => ({ key: k, label: TRADEIN_LABELS[k] ?? k, value: counts[k] }))].map((s) => (
          <motion.button
            key={s.key}
            type="button"
            onClick={() => setStatus(s.key)}
            whileHover={reduce ? undefined : { y: -3 }}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            className={`rounded-xl border p-3 text-left transition-colors ${status === s.key ? "border-primary bg-primary/10" : "bg-card/60 hover:border-primary/40"}`}
          >
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-2xl font-bold tabular-nums">{s.value}</p>
          </motion.button>
        ))}
      </div>

      {/* toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search brand, model, reference, phone, IMEI…"
            aria-label="Search trade-ins"
            className="pl-9 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto" role="group" aria-label="Sort">
          <ArrowUpDown className="size-4 shrink-0 text-muted-foreground" />
          {SORTS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSort(s.key)}
              aria-pressed={sort === s.key}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${sort === s.key ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/40"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* status filter chips */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {["all", ...statusKeys].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setStatus(k)}
            aria-pressed={status === k}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${status === k ? "border-primary bg-primary/10 text-primary" : "hover:border-primary/40"}`}
          >
            {k === "all" ? "All" : TRADEIN_LABELS[k] ?? k}
            <span className="ml-1 tabular-nums text-muted-foreground">{k === "all" ? items.length : counts[k]}</span>
          </button>
        ))}
      </div>

      {/* list */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
          Koi request match nahi hui.{" "}
          <button
            type="button"
            className="font-semibold text-primary hover:underline"
            onClick={() => {
              setQuery("");
              setStatus("all");
            }}
          >
            Filters reset karein
          </button>
        </div>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((t, i) => (
              <motion.li
                key={t.id}
                layout={reduce ? false : "position"}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3, delay: reduce ? 0 : Math.min(i * 0.04, 0.25) }}
              >
                <Row t={t} editable={editable} reduce={reduce} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}