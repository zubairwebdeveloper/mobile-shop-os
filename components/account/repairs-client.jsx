"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
  Check,
  Copy,
  Loader2,
  Search,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { accountAction } from "@/lib/account/client";
import { REPAIR_LABELS } from "@/lib/shop/repair-status";
import { repairBookSchema } from "@/lib/validations/account";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { listMyRepairs } from "@/services/firebase/account";

/* ───────────────── animated button (shine + lift + press) ─────────────────
   Plain wrapper, no asChild. Works with every Button variant. */

function ShineButton({
  children,
  reduce,
  className = "",
  wrapperClassName = "",
  ...props
}) {
  return (
    <motion.span
      className={`inline-flex ${wrapperClassName}`}
      whileHover={reduce || props.disabled ? undefined : { y: -2, scale: 1.03 }}
      whileTap={reduce || props.disabled ? undefined : { scale: 0.95, y: 0 }}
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
        <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
          {children}
        </span>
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
  const rotateX = useTransform(sy, [-0.5, 0.5], [5, -5]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-6, 6]);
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

/* ─────────────────────────── booking form ─────────────────────────── */

function BookForm({ user, defaults, onBooked, reduce }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(repairBookSchema),
    defaultValues: {
      customerName: user.displayName ?? "",
      phone: "",
      deviceModel: defaults.model,
      imei: defaults.imei,
      issue: "",
    },
  });

  async function onSubmit(values) {
    try {
      const res = await accountAction("repair-book", values);
      toast.success(
        res?.warrantyClaim
          ? "Booked. This repair is covered by your warranty."
          : "Repair booked. Bring your device to the shop.",
      );
      reset({ ...values, deviceModel: "", imei: "", issue: "" });
      onBooked();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const field = (name, label, props = {}, description) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const len = String(field.value ?? "").length;
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`rb-${name}`}>{label}</FieldLabel>
            {props.multiline ? (
              <Textarea
                {...field}
                id={`rb-${name}`}
                rows={3}
                maxLength={400}
                aria-invalid={fieldState.invalid}
                disabled={isSubmitting}
              />
            ) : (
              <Input
                {...field}
                id={`rb-${name}`}
                aria-invalid={fieldState.invalid}
                disabled={isSubmitting}
                {...props}
              />
            )}
            {props.multiline && (
              <p
                className="text-right text-xs tabular-nums text-muted-foreground"
                aria-live="off"
              >
                {len}/400
              </p>
            )}
            {name === "imei" && len > 0 && (
              <p
                className={`flex items-center gap-1 text-xs ${len === 15 ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}
              >
                {len === 15 ? <Check className="size-3" /> : null}
                {len === 15 ? "IMEI looks complete" : `${len}/15 digits`}
              </p>
            )}
            {description && <FieldDescription>{description}</FieldDescription>}
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        );
      }}
    />
  );

  return (
    <Card className="h-fit border-border/60 bg-card/80 shadow-sm backdrop-blur lg:sticky lg:top-6">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <Wrench className="size-4" />
            </span>
            Book a repair
          </CardTitle>
          <CardDescription>
            The shop confirms when it receives your device. We will notify you
            at each step.
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            {field("customerName", "Your name", { autoComplete: "name" })}
            {field("phone", "Mobile number", {
              type: "tel",
              placeholder: "0300 1234567",
              autoComplete: "tel",
            })}
            {field("deviceModel", "Device model")}
            {field(
              "imei",
              "IMEI (optional)",
              { inputMode: "numeric", maxLength: 15 },
              "Dial *#06# to see it. Needed to check your warranty.",
            )}
            {field("issue", "What is wrong?", { multiline: true })}
            <ShineButton
              type="submit"
              reduce={reduce}
              disabled={isSubmitting}
              wrapperClassName="w-full"
              className="w-full"
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />} Book
              repair
            </ShineButton>
          </FieldGroup>
        </CardContent>
      </form>
    </Card>
  );
}

/* ─────────────────────────── one repair ─────────────────────────── */

function RepairCard({ r, reduce, onCancel }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyRef() {
    try {
      await navigator.clipboard.writeText(r.reference);
      setCopied(true);
      toast.success("Reference copied.");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Copy failed.");
    }
  }

  async function doCancel() {
    setBusy(true);
    await onCancel(r.id);
    setBusy(false);
    setConfirming(false);
  }

  const history = r.history ?? [];
  const lastIndex = history.length - 1;

  return (
    <Tilt disabled={reduce || confirming || busy}>
      <Card className="overflow-hidden border-border/60 bg-card/80 shadow-sm backdrop-blur transition-shadow hover:shadow-xl">
        <CardHeader
          style={{ transform: reduce ? undefined : "translateZ(24px)" }}
        >
          <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
            <button
              type="button"
              onClick={copyRef}
              aria-label={`Copy reference ${r.reference}`}
              className="inline-flex items-center gap-1.5 rounded font-mono transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {r.reference}
              {copied ? (
                <Check className="size-3.5 text-emerald-500" />
              ) : (
                <Copy className="size-3.5 text-muted-foreground" />
              )}
            </button>
            <span className="flex gap-2">
              {r.warrantyClaim && (
                <Badge variant="mint">
                  <ShieldCheck className="mr-1 size-3" />
                  Under warranty
                </Badge>
              )}
              <Badge variant="secondary">
                {REPAIR_LABELS[r.statusKey] ?? r.statusKey}
              </Badge>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div style={{ transform: reduce ? undefined : "translateZ(14px)" }}>
            <p className="font-semibold">{r.deviceModel}</p>
            <p className="text-muted-foreground">{r.issue}</p>
          </div>

          {r.estimate > 0 && (
            <p>
              Estimate {formatPrice(r.estimate)}
              {r.statusKey === "delivered" && (
                <span className="ml-2 font-semibold">
                  · Charged {formatPrice(r.charge)}
                </span>
              )}
            </p>
          )}

          {/* progress timeline */}
          {history.length > 0 && (
            <ol
              className="relative space-y-3 border-t pt-3 text-xs"
              aria-label="Progress"
            >
              <span
                aria-hidden="true"
                className="absolute top-5 bottom-2 left-[5px] w-px bg-border"
              />
              {history.map((h, i) => {
                const latest = i === lastIndex;
                return (
                  <motion.li
                    key={i}
                    initial={reduce ? false : { opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      delay: reduce ? 0 : i * 0.06,
                      duration: 0.25,
                    }}
                    className="relative flex gap-3 pl-0.5"
                  >
                    <span
                      className="relative mt-0.5 flex size-3 shrink-0"
                      aria-hidden="true"
                    >
                      {latest && (
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/50 motion-reduce:animate-none" />
                      )}
                      <span
                        className={`relative inline-flex size-3 rounded-full border-2 ${latest ? "border-primary bg-primary" : "border-muted-foreground/40 bg-background"}`}
                      />
                    </span>
                    <span
                      className={
                        latest ? "text-foreground" : "text-muted-foreground"
                      }
                    >
                      <span className={latest ? "font-semibold" : ""}>
                        {REPAIR_LABELS[h.status] ?? h.status}
                      </span>
                      {h.at ? ` · ${formatDate(h.at)}` : ""}
                      {h.note ? ` · ${h.note}` : ""}
                    </span>
                  </motion.li>
                );
              })}
            </ol>
          )}

          {r.statusKey === "requested" && (
            <div className="flex flex-wrap items-center gap-2">
              {!confirming ? (
                <ShineButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  reduce={reduce}
                  onClick={() => setConfirming(true)}
                >
                  Cancel booking
                </ShineButton>
              ) : (
                <>
                  <span className="text-xs text-muted-foreground">
                    Cancel this booking?
                  </span>
                  <ShineButton
                    type="button"
                    variant="destructive"
                    size="sm"
                    reduce={reduce}
                    disabled={busy}
                    onClick={doCancel}
                  >
                    {busy && <Loader2 className="size-3.5 animate-spin" />} Yes,
                    cancel
                  </ShineButton>
                  <ShineButton
                    type="button"
                    variant="outline"
                    size="sm"
                    reduce={reduce}
                    disabled={busy}
                    onClick={() => setConfirming(false)}
                  >
                    Keep it
                  </ShineButton>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </Tilt>
  );
}

/* ─────────────────────────────── main ─────────────────────────────── */

export function RepairsClient() {
  const { user } = useAuth();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const { status, data, reload } = useOwnData(
    () => listMyRepairs(user.uid),
    [user.uid],
  );
  const defaults = {
    model: params.get("model") ?? "",
    imei: params.get("imei") ?? "",
  };
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  async function cancel(repairId) {
    try {
      await accountAction("repair-cancel", { repairId });
      toast.success("Repair booking cancelled.");
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const list = status === "ready" ? data : [];

  const counts = useMemo(() => {
    const c = {};
    for (const r of list) c[r.statusKey] = (c[r.statusKey] ?? 0) + 1;
    return c;
  }, [list]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((r) => {
      if (filter !== "all" && r.statusKey !== filter) return false;
      if (!q) return true;
      return [r.reference, r.deviceModel, r.issue].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      );
    });
  }, [list, query, filter]);

  const showTools = list.length > 2;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-4">
        {status === "loading" && <LoadingList />}
        {status === "error" && <LoadError />}
        {status === "ready" && (
          <>
            {showTools && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search reference, device or issue…"
                    aria-label="Search repairs"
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
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Filter by status"
                >
                  {["all", ...Object.keys(counts)].map((k) => (
                    <motion.button
                      key={k}
                      type="button"
                      onClick={() => setFilter(k)}
                      aria-pressed={filter === k}
                      whileHover={reduce ? undefined : { y: -2 }}
                      whileTap={reduce ? undefined : { scale: 0.95 }}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        filter === k
                          ? "border-primary bg-primary/10 text-primary"
                          : "hover:border-primary/40"
                      }`}
                    >
                      {k === "all" ? "All" : (REPAIR_LABELS[k] ?? k)}
                      <span className="ml-1 tabular-nums text-muted-foreground">
                        {k === "all" ? list.length : counts[k]}
                      </span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {list.length === 0 ? (
              <div className="grid place-items-center rounded-xl border border-dashed py-12 text-center">
                <Wrench className="mb-2 size-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">No repairs yet.</p>
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                Koi repair match nahi hui.{" "}
                <button
                  type="button"
                  className="font-semibold text-primary hover:underline"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
                  Filters reset karein
                </button>
              </div>
            ) : (
              <ul className="space-y-4">
                <AnimatePresence mode="popLayout" initial={false}>
                  {visible.map((r, i) => (
                    <motion.li
                      key={r.id}
                      layout={reduce ? false : "position"}
                      initial={reduce ? false : { opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{
                        duration: 0.3,
                        delay: reduce ? 0 : Math.min(i * 0.04, 0.24),
                      }}
                    >
                      <RepairCard r={r} reduce={reduce} onCancel={cancel} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </>
        )}
      </div>
      <BookForm
        key={`${defaults.model}|${defaults.imei}`}
        user={user}
        defaults={defaults}
        onBooked={reload}
        reduce={reduce}
      />
    </div>
  );
}
