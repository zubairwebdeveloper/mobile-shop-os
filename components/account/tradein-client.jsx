"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Loader2,
  Repeat,
  Smartphone,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { accountAction } from "@/lib/account/client";
import { TRADEIN_LABELS } from "@/lib/shop/tradein-status";
import { tradeInSchema } from "@/lib/validations/account";
import { cn } from "@/lib/utils";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { listMyTradeIns } from "@/services/firebase/account";

const CONDITIONS = [
  ["like_new", "Like new"],
  ["good", "Good (light wear)"],
  ["fair", "Fair (visible wear)"],
  ["poor", "Poor (cracks / faults)"],
];
const num = (v) => (v === "" ? undefined : Number(v));

// Seedha raasta: review -> offer -> accept -> complete. Baqi (declined/rejected/cancelled) raaste ka end hain.
const STEPS = [
  ["submitted", "Review"],
  ["offered", "Offer"],
  ["accepted", "Accepted"],
  ["completed", "Done"],
];
const STEP_INDEX = Object.fromEntries(STEPS.map(([k], i) => [k, i]));
const ENDED = new Set(["declined", "rejected", "cancelled"]);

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

function Stepper({ status }) {
  const reduce = useReducedMotion();
  const current = STEP_INDEX[status] ?? 0;
  return (
    <ol className="flex items-center gap-1" aria-label="Progress">
      {STEPS.map(([key, label], i) => {
        const done = i < current || status === "completed";
        const active = i === current && status !== "completed";
        return (
          <li
            key={key}
            className="flex flex-1 items-center gap-1 last:flex-none"
            aria-current={active ? "step" : undefined}
          >
            <span className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "relative grid size-6 place-items-center rounded-full border-2 text-[10px] font-bold transition-colors duration-500",
                  done
                    ? "border-primary bg-primary text-primary-foreground"
                    : active
                      ? "border-primary text-primary"
                      : "border-border text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
                {active && !reduce && (
                  <span
                    aria-hidden="true"
                    className="absolute size-6 animate-ping rounded-full border border-primary/40"
                  />
                )}
              </span>
              <span
                className={cn(
                  "text-[10px] font-medium",
                  active || done ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </span>
            {i < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className="relative mb-4 h-0.5 flex-1 overflow-hidden rounded bg-border"
              >
                <span
                  className={cn(
                    "absolute inset-0 origin-left bg-primary transition-transform duration-700",
                    i < current || status === "completed"
                      ? "scale-x-100"
                      : "scale-x-0",
                  )}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function TradeInForm({ onSent }) {
  const reduce = useReducedMotion();
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(tradeInSchema),
    defaultValues: {
      brand: "",
      model: "",
      storage: undefined,
      condition: "good",
      imei: "",
      hasBox: false,
      notes: "",
      expectedPrice: undefined,
      phone: "",
    },
  });
  const [imei, notes] = watch(["imei", "notes"]);

  async function onSubmit(values) {
    try {
      await accountAction("tradein-submit", values);
      toast.success("Request sent. We will review it and make an offer.");
      reset();
      onSent();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const text = (name, label, props = {}, hint) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`ti-${name}`}>{label}</FieldLabel>
          {props.multiline ? (
            <Textarea
              {...field}
              id={`ti-${name}`}
              rows={3}
              maxLength={300}
              aria-invalid={fieldState.invalid}
              disabled={isSubmitting}
            />
          ) : props.numeric ? (
            <Input
              id={`ti-${name}`}
              inputMode="numeric"
              value={field.value ?? ""}
              onChange={(e) => field.onChange(num(e.target.value))}
              aria-invalid={fieldState.invalid}
              disabled={isSubmitting}
            />
          ) : (
            <Input
              {...field}
              value={field.value ?? ""}
              id={`ti-${name}`}
              aria-invalid={fieldState.invalid}
              disabled={isSubmitting}
              {...props}
            />
          )}
          {hint && (
            <FieldDescription className="text-right tabular-nums">
              {hint}
            </FieldDescription>
          )}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <div className="h-fit [perspective:1100px] lg:sticky lg:top-24">
      <Card className="relative overflow-hidden transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(1.5deg)_rotateY(-1.5deg)_translateY(-2px)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-primary/10 blur-3xl"
        />
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                <Repeat className="size-4" />
              </span>
              Trade in your phone
            </CardTitle>
            <CardDescription>
              Tell us about your phone. The final offer is made after our team
              reviews it.
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-4">
            <FieldGroup>
              {text("brand", "Brand")}
              {text("model", "Model")}
              {text("storage", "Storage (GB, optional)", { numeric: true })}
              <Controller
                name="condition"
                control={control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ti-condition">Condition</FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger id="ti-condition">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CONDITIONS.map(([v, l]) => (
                          <SelectItem key={v} value={v}>
                            {l}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              {text(
                "imei",
                "IMEI (optional)",
                { inputMode: "numeric", maxLength: 15 },
                `${(imei ?? "").length}/15`,
              )}
              {text("expectedPrice", "Expected price in Rs. (optional)", {
                numeric: true,
              })}
              {text("phone", "Your mobile number", {
                type: "tel",
                placeholder: "0300 1234567",
              })}
              {text(
                "notes",
                "Notes (optional)",
                { multiline: true },
                `${(notes ?? "").length}/300`,
              )}
              <Controller
                name="hasBox"
                control={control}
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <Checkbox
                      id="ti-box"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isSubmitting}
                    />
                    <FieldLabel htmlFor="ti-box" className="font-normal">
                      I have the box and accessories
                    </FieldLabel>
                  </Field>
                )}
              />
              <Button
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  "group/req relative overflow-hidden",
                  !reduce &&
                    "transition-transform duration-200 hover:-translate-y-0.5 active:scale-95",
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/req:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}{" "}
                  Request offer
                  {!isSubmitting && (
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover/req:translate-x-1.5" />
                  )}
                </span>
              </Button>
            </FieldGroup>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}

export function TradeInClient() {
  const { user } = useAuth();
  const reduce = useReducedMotion();
  const { status, data, reload } = useOwnData(
    () => listMyTradeIns(user.uid),
    [user.uid],
  );
  const [pending, setPending] = useState(null);

  // "N" dabane par naya trade-in form ka pehla field.
  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "n" || e.key === "N") {
        const el = document.getElementById("ti-brand");
        if (el) {
          e.preventDefault();
          el.scrollIntoView({
            behavior: reduce ? "auto" : "smooth",
            block: "center",
          });
          el.focus({ preventScroll: true });
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reduce]);

  async function respond(tradeInId, decision) {
    setPending(`${tradeInId}:${decision}`);
    try {
      await accountAction("tradein-respond", { tradeInId, decision });
      toast.success(
        decision === "accept"
          ? "Offer accepted. Visit the shop with your phone."
          : "Offer declined.",
      );
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setPending(null);
    }
  }

  const waiting =
    status === "ready"
      ? data.filter((t) => t.statusKey === "offered").length
      : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div className="min-w-0">
        {status === "loading" && <LoadingList />}
        {status === "error" && <LoadError />}
        {status === "ready" && (
          <>
            {waiting > 0 && (
              <p
                role="status"
                className="mb-4 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm font-medium"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 rounded-full bg-primary",
                    !reduce && "animate-pulse",
                  )}
                />
                {waiting} offer{waiting === 1 ? "" : "s"} waiting for your
                answer.
              </p>
            )}
            <ul className="space-y-4">
              {data.length === 0 && (
                <li className="grid place-items-center rounded-2xl border border-dashed p-10 text-center">
                  <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <Smartphone className="size-6" />
                  </span>
                  <p className="font-semibold">No trade-in requests yet</p>
                  <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                    Tell us about your old phone using the form and we will make
                    an offer. Press <Kbd>N</Kbd> to start.
                  </p>
                </li>
              )}
              {data.map((t, i) => {
                const ended = ENDED.has(t.statusKey);
                const offered = t.statusKey === "offered";
                return (
                  <li key={t.id}>
                    <motion.div
                      initial={reduce ? false : { opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: Math.min(i, 6) * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="[perspective:1000px]"
                    >
                      <Card
                        className={cn(
                          "group/ti transition-all duration-300 [transform-style:preserve-3d] hover:shadow-lg motion-safe:hover:[transform:rotateX(1deg)_translateY(-2px)]",
                          offered
                            ? "border-primary/50"
                            : "hover:border-primary/40",
                        )}
                      >
                        <CardHeader>
                          <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                            <span className="relative">
                              {t.brand} {t.model}
                              <span
                                aria-hidden="true"
                                className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover/ti:scale-x-100"
                              />
                            </span>
                            <Badge variant={offered ? "mint" : "secondary"}>
                              {TRADEIN_LABELS[t.statusKey] ?? t.statusKey}
                            </Badge>
                          </CardTitle>
                          <p className="text-xs text-muted-foreground">
                            {t.reference} ·{" "}
                            {t.createdAt ? formatDate(t.createdAt) : ""}
                          </p>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                          {!ended && STEP_INDEX[t.statusKey] !== undefined && (
                            <Stepper status={t.statusKey} />
                          )}
                          {t.offer != null && (
                            <motion.div
                              initial={
                                reduce ? false : { opacity: 0, scale: 0.96 }
                              }
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ duration: 0.35 }}
                              className="rounded-xl border bg-gradient-to-br from-primary/10 via-card to-card p-4"
                            >
                              <p className="text-xs font-semibold text-muted-foreground">
                                Our offer
                              </p>
                              <p className="font-heading text-2xl font-extrabold text-primary">
                                {formatPrice(t.offer)}
                              </p>
                              {t.offerNote && (
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {t.offerNote}
                                </p>
                              )}
                            </motion.div>
                          )}
                          {offered && (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                disabled={pending !== null}
                                onClick={() => respond(t.id, "accept")}
                                className={cn(
                                  "group/ac relative overflow-hidden",
                                  !reduce &&
                                    "transition-transform duration-200 hover:-translate-y-0.5 active:scale-95",
                                )}
                              >
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/ac:scale-x-100"
                                />
                                <span className="relative flex items-center gap-1.5">
                                  {pending === `${t.id}:accept` ? (
                                    <Loader2 className="size-4 animate-spin" />
                                  ) : (
                                    <Check className="size-4" />
                                  )}{" "}
                                  Accept offer
                                  <ArrowRight className="size-4 transition-transform duration-300 group-hover/ac:translate-x-1" />
                                </span>
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={pending !== null}
                                onClick={() => respond(t.id, "decline")}
                              >
                                {pending === `${t.id}:decline` ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <X className="size-4" />
                                )}{" "}
                                Decline
                              </Button>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground">
                            The final price is confirmed after the shop inspects
                            your phone.
                          </p>
                        </CardContent>
                      </Card>
                    </motion.div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
      <TradeInForm onSent={reload} />
    </div>
  );
}
