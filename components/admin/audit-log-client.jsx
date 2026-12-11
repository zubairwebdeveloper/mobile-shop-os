"use client";

import { useMemo, useState } from "react";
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
import { Activity, CheckCircle2, ChevronDown, Clock, Copy, Download, Search, ShieldAlert, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const PAGE_SIZE = 30;

const groupOf = (action) => String(action ?? "").split(/[._:\-/]/)[0] || "other";

function csvCell(v) {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

/* ───────────────────── 3D tilt wrapper ───────────────────── */

function Tilt({ children, disabled }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 20 });
  const sy = useSpring(y, { stiffness: 220, damping: 20 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [5, -5]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-6, 6]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(360px circle at ${gx}% ${gy}%, rgba(255,255,255,0.13), transparent 55%)`;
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
    <div style={{ perspective: 1000 }} onPointerMove={onMove} onPointerEnter={() => setHovered(true)} onPointerLeave={reset}>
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

/* ───────────────────── small pieces ───────────────────── */

function ResultBadge({ l }) {
  return <Badge variant={l.ok ? "mint" : "destructive"}>{l.ok ? "OK" : l.note || "Failed"}</Badge>;
}

function StatusDot({ ok }) {
  return (
    <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
      {!ok && <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500/60 motion-reduce:animate-none" />}
      <span className={`relative inline-flex size-2.5 rounded-full ${ok ? "bg-emerald-500" : "bg-red-500"}`} />
    </span>
  );
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied.`);
  } catch {
    toast.error("Copy failed.");
  }
}

function Details({ l }) {
  return (
    <div className="grid gap-3 rounded-lg bg-muted/50 p-3 text-xs sm:grid-cols-2">
      <div>
        <p className="mb-0.5 font-semibold uppercase text-muted-foreground">Target</p>
        <p className="break-all font-mono">{l.target || "-"}</p>
      </div>
      <div>
        <p className="mb-0.5 font-semibold uppercase text-muted-foreground">Note</p>
        <p>{l.note || "-"}</p>
      </div>
      <div>
        <p className="mb-0.5 font-semibold uppercase text-muted-foreground">Actor</p>
        <p>
          {l.actorEmail} {l.role && <span className="text-muted-foreground">({l.role})</span>}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <motion.button
          type="button"
          onClick={() => copyText(l.target, "Target")}
          disabled={!l.target}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.94 }}
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-medium transition-colors hover:border-primary hover:bg-primary/10 disabled:opacity-50"
        >
          <Copy className="size-3" /> Copy target
        </motion.button>
        <motion.button
          type="button"
          onClick={() => copyText(l.id, "Entry ID")}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.94 }}
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-medium transition-colors hover:border-primary hover:bg-primary/10"
        >
          <Copy className="size-3" /> Copy ID
        </motion.button>
      </div>
    </div>
  );
}

/* ─────────────────────── mobile card ─────────────────────── */

function LogCard({ l, reduce }) {
  const [open, setOpen] = useState(false);
  return (
    <Tilt disabled={reduce}>
      <Card className="gap-3 border-border/60 bg-card/80 p-4 shadow-sm backdrop-blur transition-shadow hover:shadow-xl">
        <div className="flex items-start justify-between gap-2" style={{ transform: reduce ? undefined : "translateZ(22px)" }}>
          <div className="flex min-w-0 items-center gap-2">
            <StatusDot ok={l.ok} />
            <p className="truncate font-mono text-xs font-semibold">{l.action}</p>
          </div>
          <ResultBadge l={l} />
        </div>
        <div className="text-sm" style={{ transform: reduce ? undefined : "translateZ(12px)" }}>
          <p className="break-all">
            {l.actorEmail} <span className="text-xs text-muted-foreground">{l.role}</span>
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" />
            {l.whenText}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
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
              transition={{ duration: reduce ? 0 : 0.22 }}
              className="overflow-hidden"
            >
              <Details l={l} />
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </Tilt>
  );
}

/* ─────────────────────── desktop row ─────────────────────── */

function LogRow({ l, reduce }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <tr className={`group border-b transition-colors hover:bg-primary/5 ${open ? "bg-primary/5" : ""} ${open ? "" : "last:border-0"}`}>
        <td className="p-3 whitespace-nowrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? "Hide details" : "Show details"}
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {l.whenText}
          </div>
        </td>
        <td className="p-3">
          {l.actorEmail} <span className="text-xs text-muted-foreground">{l.role}</span>
        </td>
        <td className="p-3 font-mono text-xs">
          <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">{l.action}</span>
        </td>
        <td className="p-3 font-mono text-xs break-all">{l.target}</td>
        <td className="p-3">
          <div className="flex items-center gap-2">
            <StatusDot ok={l.ok} />
            <ResultBadge l={l} />
          </div>
        </td>
      </tr>
      <AnimatePresence initial={false}>
        {open && (
          <tr className="border-b last:border-0">
            <td colSpan={5} className="p-0">
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.22 }}
                className="overflow-hidden"
              >
                <div className="px-3 pb-3">
                  <Details l={l} />
                </div>
              </motion.div>
            </td>
          </tr>
        )}
      </AnimatePresence>
    </>
  );
}

/* ─────────────────────────── main ─────────────────────────── */

export function AuditLogClient({ logs, last24h = 0 }) {
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState("all"); // all | ok | failed
  const [group, setGroup] = useState("all");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const okCount = useMemo(() => logs.filter((l) => l.ok).length, [logs]);
  const failedCount = logs.length - okCount;

  const groups = useMemo(() => {
    const c = {};
    for (const l of logs) {
      const g = groupOf(l.action);
      c[g] = (c[g] ?? 0) + 1;
    }
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      if (result === "ok" && !l.ok) return false;
      if (result === "failed" && l.ok) return false;
      if (group !== "all" && groupOf(l.action) !== group) return false;
      if (!q) return true;
      return [l.actorEmail, l.role, l.action, l.target, l.note].some((v) => String(v ?? "").toLowerCase().includes(q));
    });
  }, [logs, query, result, group]);

  const shown = filtered.slice(0, limit);

  function resetPaging(fn) {
    return (v) => {
      fn(v);
      setLimit(PAGE_SIZE);
    };
  }
  const setQ = resetPaging(setQuery);
  const setRes = resetPaging(setResult);
  const setGrp = resetPaging(setGroup);

  function exportCsv() {
    const head = ["When", "Actor", "Role", "Action", "Target", "Result", "Note"];
    const lines = [head.map(csvCell).join(",")];
    for (const l of filtered) {
      lines.push([l.whenText, l.actorEmail, l.role, l.action, l.target, l.ok ? "OK" : "Failed", l.note].map(csvCell).join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "audit-log.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} entries.`);
  }

  if (logs.length === 0) {
    return (
      <div className="grid place-items-center rounded-xl border border-dashed py-14 text-center">
        <Activity className="mb-2 size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No entries yet.</p>
      </div>
    );
  }

  const STATS = [
    { key: "all", label: "Entries", value: logs.length, icon: Activity },
    { key: "ok", label: "Successful", value: okCount, icon: CheckCircle2 },
    { key: "failed", label: "Failed", value: failedCount, icon: ShieldAlert },
    { key: null, label: "Last 24h", value: last24h, icon: Clock },
  ];

  return (
    <div className="space-y-4">
      {/* stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {STATS.map((s) => {
          const Icon = s.icon;
          const clickable = s.key !== null;
          return (
            <motion.button
              key={s.label}
              type="button"
              disabled={!clickable}
              onClick={() => clickable && setRes(s.key)}
              aria-pressed={clickable ? result === s.key : undefined}
              whileHover={reduce || !clickable ? undefined : { y: -3 }}
              whileTap={reduce || !clickable ? undefined : { scale: 0.97 }}
              className={`rounded-xl border p-3 text-left transition-colors ${
                clickable && result === s.key ? "border-primary bg-primary/10" : "bg-card/60"
              } ${clickable ? "hover:border-primary/40" : "cursor-default"}`}
            >
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="size-3.5" />
                {s.label}
              </p>
              <p className="text-2xl font-bold tabular-nums">{s.value}</p>
            </motion.button>
          );
        })}
      </div>

      {/* toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search email, action, target, note…"
            aria-label="Search audit log"
            className="pl-9 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <motion.span
          className="inline-flex"
          whileHover={reduce ? undefined : { y: -2, scale: 1.04 }}
          whileTap={reduce ? undefined : { scale: 0.94 }}
          transition={{ type: "spring", stiffness: 420, damping: 22 }}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="group/btn relative overflow-hidden shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/25"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover/btn:translate-x-[400%]"
            />
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <Download className="size-3.5" />
              Export CSV
            </span>
          </Button>
        </motion.span>
      </div>

      {/* action group chips */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by action type">
        {[["all", logs.length], ...groups].map(([k, n]) => (
          <button
            key={k}
            type="button"
            onClick={() => setGrp(k)}
            aria-pressed={group === k}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              group === k ? "border-primary bg-primary/10 text-primary" : "hover:border-primary/40"
            }`}
          >
            <span className={k === "all" ? "" : "font-mono"}>{k === "all" ? "All actions" : k}</span>
            <span className="ml-1 tabular-nums text-muted-foreground">{n}</span>
          </button>
        ))}
      </div>

      {/* empty after filtering */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
          Koi entry match nahi hui.{" "}
          <button
            type="button"
            className="font-semibold text-primary hover:underline"
            onClick={() => {
              setQuery("");
              setResult("all");
              setGroup("all");
            }}
          >
            Filters reset karein
          </button>
        </div>
      ) : (
        <>
          {/* mobile: 3D cards */}
          <ul className="space-y-4 md:hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map((l, i) => (
                <motion.li
                  key={l.id}
                  layout={reduce ? false : "position"}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.28, delay: reduce ? 0 : Math.min(i * 0.03, 0.2) }}
                >
                  <LogCard l={l} reduce={reduce} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {/* desktop: table */}
          <div className="hidden overflow-x-auto rounded-xl border bg-background md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Audit log entries</caption>
              <thead className="border-b text-xs text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="p-3">When</th>
                  <th scope="col" className="p-3">Who</th>
                  <th scope="col" className="p-3">Action</th>
                  <th scope="col" className="p-3">Target</th>
                  <th scope="col" className="p-3">Result</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <LogRow key={l.id} l={l} reduce={reduce} />
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Showing {shown.length} of {filtered.length}
            </span>
            {filtered.length > limit && (
              <motion.button
                type="button"
                onClick={() => setLimit((n) => n + PAGE_SIZE)}
                whileHover={reduce ? undefined : { y: -2 }}
                whileTap={reduce ? undefined : { scale: 0.95 }}
                className="rounded-full border px-4 py-1.5 font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary/10"
              >
                Load more
              </motion.button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
