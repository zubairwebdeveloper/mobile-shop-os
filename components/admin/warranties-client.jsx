"use client";

import { useEffect, useMemo, useState } from "react";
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
  AlertTriangle,
  ArrowUpDown,
  Check,
  Copy,
  MessageCircle,
  ShieldCheck,
  ShieldOff,
  ShieldX,
  Smartphone,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useListFilter } from "@/components/admin/list-filter";
import { formatDate } from "@/lib/utils/format";

const textOf = (w) =>
  `${w.imei} ${w.productName} ${w.customerName} ${w.customerPhone} ${w.orderReference} ${w.status}`;
const VARIANT = { active: "mint", expired: "secondary", void: "outline" };
const DAY = 86400000;
const SOON_DAYS = 30;

const SORTS = [
  { key: "soonest", label: "Expiring soonest" },
  { key: "latest", label: "Valid longest" },
  { key: "name", label: "Customer A–Z" },
];

/* ───────────────────────── helpers ───────────────────────── */

function whatsappLink(phone, text) {
  let digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function daysLeftOf(w, now) {
  if (!w.endsAt || now == null) return null;
  return Math.ceil((new Date(w.endsAt).getTime() - now) / DAY);
}

function progressOf(w, now) {
  if (!w.endsAt || !w.startsAt || now == null) return null;
  const start = new Date(w.startsAt).getTime();
  const end = new Date(w.endsAt).getTime();
  if (!(end > start)) return null;
  return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
}

function leftLabel(days) {
  if (days == null) return "";
  if (days < 0) return `Expired ${Math.abs(days)}d ago`;
  if (days === 0) return "Expires today";
  return `${days}d left`;
}

/* ───────────────────── small UI pieces ───────────────────── */

function CopyImei({ imei }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(imei);
      setDone(true);
      toast.success("IMEI copied.");
      setTimeout(() => setDone(false), 1600);
    } catch {
      toast.error("Copy failed.");
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy IMEI ${imei}`}
      className="inline-flex items-center gap-1 rounded px-0.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {done ? (
        <Check className="size-3 text-emerald-500" />
      ) : (
        <Copy className="size-3" />
      )}
      {imei}
    </button>
  );
}

function ExpiryBar({ w, now, reduce }) {
  const days = daysLeftOf(w, now);
  const pct = progressOf(w, now);
  if (days == null) return null;
  const soon = w.status === "active" && days >= 0 && days <= SOON_DAYS;
  const color =
    w.status !== "active" || days < 0
      ? "bg-zinc-400"
      : soon
        ? "bg-amber-500"
        : "bg-emerald-500";
  return (
    <div className="space-y-1">
      <p
        className={`text-xs font-medium ${soon ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}
      >
        {soon && <AlertTriangle className="mr-1 inline size-3" />}
        {leftLabel(days)}
      </p>
      {pct != null && (
        <div
          className="h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={Math.round(pct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Warranty used"
        >
          <motion.div
            className={`h-full rounded-full ${color}`}
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: reduce ? 0 : 0.9, ease: "easeOut" }}
          />
        </div>
      )}
    </div>
  );
}

function ContactButton({ w, reduce }) {
  return (
    <motion.a
      href={whatsappLink(
        w.customerPhone,
        `Assalam o Alaikum ${w.customerName}! Zubair Mobile warranty (${w.productName}, IMEI ${w.imei}) ke baare mein.`,
      )}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${w.customerName}`}
      whileHover={reduce ? undefined : { y: -2, scale: 1.08 }}
      whileTap={reduce ? undefined : { scale: 0.92 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      className="group/wa relative inline-flex items-center gap-1 overflow-hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:shadow-md hover:shadow-emerald-500/20 dark:text-emerald-300"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover/wa:translate-x-[400%]"
      />
      <MessageCircle className="relative size-3" />
      <span className="relative">WhatsApp</span>
    </motion.a>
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
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(380px circle at ${gx}% ${gy}%, rgba(255,255,255,0.14), transparent 55%)`;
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
    <div
      style={{ perspective: 1000 }}
      onPointerMove={onMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={reset}
    >
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        animate={{ scale: hovered ? 1.02 : 1 }}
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

/* ─────────────────── mobile warranty card ─────────────────── */

function WarrantyCard({ w, now, reduce }) {
  return (
    <Tilt disabled={reduce}>
      <Card className="gap-3 border-border/60 bg-card/80 p-4 shadow-sm backdrop-blur transition-shadow hover:shadow-xl">
        <div
          className="flex items-start justify-between gap-2"
          style={{ transform: reduce ? undefined : "translateZ(24px)" }}
        >
          <div className="flex min-w-0 items-start gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Smartphone className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{w.productName}</p>
              <CopyImei imei={w.imei} />
            </div>
          </div>
          <Badge variant={VARIANT[w.status]} className="capitalize">
            {w.status}
          </Badge>
        </div>

        <div
          className="text-sm"
          style={{ transform: reduce ? undefined : "translateZ(14px)" }}
        >
          <p>{w.customerName}</p>
          <p className="text-xs text-muted-foreground">
            {w.customerPhone} · {w.orderReference}
          </p>
        </div>

        <div style={{ transform: reduce ? undefined : "translateZ(10px)" }}>
          <p className="mb-1 text-xs text-muted-foreground">
            Valid until {w.endsAt ? formatDate(w.endsAt) : "-"}
          </p>
          <ExpiryBar w={w} now={now} reduce={reduce} />
        </div>

        <div>
          <ContactButton w={w} reduce={reduce} />
        </div>
      </Card>
    </Tilt>
  );
}

/* ─────────────────────────── main ─────────────────────────── */

export function WarrantiesClient({ warranties }) {
  const reduce = useReducedMotion();
  const { filtered, input } = useListFilter(warranties, textOf);
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("soonest");
  const [now, setNow] = useState(null);

  // set after mount so server and client markup match
  useEffect(() => {
    setNow(Date.now());
  }, []);

  const stats = useMemo(() => {
    let active = 0;
    let soon = 0;
    let expired = 0;
    let voided = 0;
    for (const w of warranties) {
      if (w.status === "active") {
        active++;
        const d = daysLeftOf(w, now);
        if (d != null && d >= 0 && d <= SOON_DAYS) soon++;
      } else if (w.status === "expired") expired++;
      else if (w.status === "void") voided++;
    }
    return { total: warranties.length, active, soon, expired, voided };
  }, [warranties, now]);

  const visible = useMemo(() => {
    let list = filtered.filter((w) => {
      if (status === "all") return true;
      if (status === "soon") {
        const d = daysLeftOf(w, now);
        return w.status === "active" && d != null && d >= 0 && d <= SOON_DAYS;
      }
      return w.status === status;
    });
    const end = (w) => (w.endsAt ? new Date(w.endsAt).getTime() : Infinity);
    list = [...list].sort((a, b) => {
      if (sort === "latest") return end(b) - end(a);
      if (sort === "name")
        return String(a.customerName ?? "").localeCompare(
          String(b.customerName ?? ""),
        );
      return end(a) - end(b);
    });
    return list;
  }, [filtered, status, sort, now]);

  const STAT_CARDS = [
    { key: "all", label: "Total", value: stats.total, icon: Smartphone },
    { key: "active", label: "Active", value: stats.active, icon: ShieldCheck },
    {
      key: "soon",
      label: `Expiring ≤${SOON_DAYS}d`,
      value: stats.soon,
      icon: AlertTriangle,
    },
    { key: "expired", label: "Expired", value: stats.expired, icon: ShieldOff },
  ];

  const empty = (
    <p className="text-muted-foreground">
      {warranties.length === 0
        ? "No warranties yet. They are created when an IMEI is assigned to an order."
        : "Koi warranty match nahi hui."}
    </p>
  );

  return (
    <div className="space-y-4">
      {/* stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {STAT_CARDS.map((s) => {
          const Icon = s.icon;
          return (
            <motion.button
              key={s.key}
              type="button"
              onClick={() => setStatus(s.key)}
              aria-pressed={status === s.key}
              whileHover={reduce ? undefined : { y: -3 }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              className={`rounded-xl border p-3 text-left transition-colors ${status === s.key ? "border-primary bg-primary/10" : "bg-card/60 hover:border-primary/40"}`}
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

      {/* search + sort */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex-1">{input}</div>
        <div
          className="flex items-center gap-1.5 overflow-x-auto"
          role="group"
          aria-label="Sort"
        >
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

      {status !== "all" && (
        <p className="text-xs text-muted-foreground">
          {visible.length} result{visible.length === 1 ? "" : "s"} ·{" "}
          <button
            type="button"
            className="font-semibold text-primary hover:underline"
            onClick={() => setStatus("all")}
          >
            Clear filter
          </button>
        </p>
      )}

      {/* mobile: 3D cards */}
      <div className="md:hidden">
        {visible.length === 0 ? (
          <Card className="p-4 text-sm">{empty}</Card>
        ) : (
          <ul className="space-y-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((w, i) => (
                <motion.li
                  key={w.id}
                  layout={reduce ? false : "position"}
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: 0.3,
                    delay: reduce ? 0 : Math.min(i * 0.04, 0.24),
                  }}
                >
                  <WarrantyCard w={w} now={now} reduce={reduce} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {/* desktop: table */}
      <Card className="hidden py-2 md:block">
        <div className="overflow-x-auto px-2">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Device</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Valid until</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-sm">
                    {empty}
                  </TableCell>
                </TableRow>
              )}
              {visible.map((w) => (
                <TableRow
                  key={w.id}
                  className="group transition-colors hover:bg-primary/5"
                >
                  <TableCell>
                    <div className="flex items-start gap-2">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-6 group-hover:scale-110">
                        <Smartphone className="size-4" />
                      </span>
                      <div>
                        <p className="font-semibold">{w.productName}</p>
                        <CopyImei imei={w.imei} />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {w.customerName}
                    <span className="block text-xs text-muted-foreground">
                      {w.customerPhone} · {w.orderReference}
                    </span>
                    <span className="mt-1 inline-block">
                      <ContactButton w={w} reduce={reduce} />
                    </span>
                  </TableCell>
                  <TableCell className="min-w-[170px]">
                    <p>{w.endsAt ? formatDate(w.endsAt) : "-"}</p>
                    <ExpiryBar w={w} now={now} reduce={reduce} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={VARIANT[w.status]} className="capitalize">
                      {w.status === "void" && (
                        <ShieldX className="mr-1 size-3" />
                      )}
                      {w.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
