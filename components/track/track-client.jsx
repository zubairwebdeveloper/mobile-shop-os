"use client";

import { apiUrl } from "@/services/firebase/tenant-path";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Check,
  CheckCheck,
  Copy,
  Loader2,
  PackageSearch,
  X,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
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
import { TRACK_STEPS } from "@/lib/orders/track";
import { STATUS_LABELS } from "@/lib/orders/status";
import { formatDate, formatPrice } from "@/lib/utils/format";

const schema = z.object({
  reference: z.string().trim().min(1, "Enter your order number"),
  phone: z.string().trim().min(1, "Enter your phone number"),
});

const LIVE_STATUSES = new Set(["pending", "processing", "confirmed"]);

function Timeline({ order }) {
  const reduceMotion = useReducedMotion();
  const cancelled = order.statusKey === "cancelled";
  const at = (s) => order.history.find((h) => h.status === s)?.at;
  const steps = cancelled ? ["pending", "cancelled"] : TRACK_STEPS;
  const current = TRACK_STEPS.indexOf(order.statusKey);
  const progressRatio = cancelled
    ? 1
    : steps.length > 1
      ? current / (steps.length - 1)
      : 0;

  return (
    <ol className="relative space-y-4" aria-label="Order progress">
      {/* Connecting line: a static track plus an animated fill that grows to the current step */}
      <span
        aria-hidden
        className="absolute top-3.5 bottom-3.5 left-[13px] w-0.5 bg-border"
      />
      <motion.span
        aria-hidden
        className={`absolute top-3.5 left-[13px] w-0.5 origin-top ${cancelled ? "bg-destructive" : "bg-primary"}`}
        initial={reduceMotion ? false : { scaleY: 0 }}
        animate={{ scaleY: progressRatio }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ height: "calc(100% - 1.75rem)" }}
      />

      {steps.map((s, i) => {
        const done = cancelled ? true : i <= current;
        const bad = s === "cancelled";
        const live = !cancelled && i === current && LIVE_STATUSES.has(s);
        return (
          <motion.li
            key={s}
            className="relative flex items-start gap-3"
            initial={reduceMotion ? false : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: i * 0.08 }}
          >
            <span
              className={
                "relative mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-2 bg-background transition-colors duration-300 " +
                (bad
                  ? "border-destructive bg-destructive text-white"
                  : done
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-transparent")
              }
            >
              {bad ? <X className="size-4" /> : <Check className="size-4" />}
              {live && (
                <span className="absolute -inset-1 rounded-full border-2 border-primary/40 animate-[ping_2s_ease-out_infinite] motion-reduce:hidden" />
              )}
            </span>
            <div>
              <p
                className={
                  "font-semibold " + (done ? "" : "text-muted-foreground")
                }
              >
                {STATUS_LABELS[s]}
              </p>
              {at(s) && (
                <p className="text-xs text-muted-foreground">
                  {formatDate(at(s))}
                </p>
              )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}

export function TrackClient() {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const resultRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { reference: "", phone: "" },
  });

  useEffect(() => {
    if (order && resultRef.current) {
      resultRef.current.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }
  }, [order, reduceMotion]);

  async function onSubmit(values) {
    setError("");
    setOrder(null);
    try {
      const res = await fetch(apiUrl("/api/track"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json().catch(() => ({}));
      if (!json.ok)
        return setError(json.error ?? "Could not look up the order.");
      setOrder(json.order);
    } catch {
      setError("Network problem. Check your connection and try again.");
    }
  }

  async function copyReference() {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard not available — silently ignore, the number is already on screen
    }
  }

  const field = (name, label, placeholder, description, props = {}) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`tr-${name}`}>{label}</FieldLabel>
          <Input
            {...field}
            id={`tr-${name}`}
            placeholder={placeholder}
            aria-invalid={fieldState.invalid}
            className="transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)]"
            {...props}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <div className="space-y-6">
      <Card className="transition-shadow duration-300 hover:shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackageSearch className="size-5 text-primary" /> Find your order
          </CardTitle>
          <CardDescription>
            You will find the order number in your confirmation and in My
            account, Orders.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              {field("reference", "Order number", "ZM-20261120-AB12", null, {
                autoCapitalize: "characters",
                autoComplete: "off",
              })}
              {field("phone", "Phone number", "0300 1234567", null, {
                inputMode: "tel",
                autoComplete: "tel",
              })}
              <motion.div
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 24 }}
              >
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}{" "}
                  Track order
                </Button>
              </motion.div>
            </FieldGroup>
          </form>
          <AnimatePresence>
            {error && (
              <motion.p
                role="alert"
                initial={reduceMotion ? false : { opacity: 0, x: 0 }}
                animate={
                  reduceMotion ? {} : { opacity: 1, x: [0, -6, 6, -4, 4, 0] }
                }
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      <AnimatePresence mode="wait">
        {order && (
          <motion.div
            key={order.reference}
            ref={resultRef}
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <Card
              aria-live="polite"
              className="transition-shadow duration-300 hover:shadow-lg"
            >
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    {order.reference}
                    <button
                      type="button"
                      onClick={copyReference}
                      aria-label="Copy order number"
                      className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {copied ? (
                          <motion.span
                            key="done"
                            initial={{ scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.6, opacity: 0 }}
                          >
                            <CheckCheck className="size-4 text-emerald-500" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="copy"
                            initial={{ scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.6, opacity: 0 }}
                          >
                            <Copy className="size-4" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  </CardTitle>
                  <Badge
                    variant={
                      order.statusKey === "cancelled" ? "secondary" : "mint"
                    }
                    className={
                      order.statusKey === "cancelled"
                        ? "bg-destructive/10 text-destructive"
                        : ""
                    }
                  >
                    {STATUS_LABELS[order.statusKey]}
                  </Badge>
                </div>
                <CardDescription>
                  Placed {formatDate(order.createdAt)}
                  {order.city && ` · ${order.city}`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Timeline order={order} />
                <ul className="divide-y rounded-xl border text-sm">
                  {order.items.map((i, idx) => (
                    <motion.li
                      key={idx}
                      className="flex justify-between gap-3 p-3"
                      initial={reduceMotion ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25, delay: 0.1 + idx * 0.05 }}
                    >
                      <span>{i.name}</span>
                      <span className="text-muted-foreground">
                        &times; {i.qty}
                      </span>
                    </motion.li>
                  ))}
                  <li className="flex justify-between gap-3 p-3 font-bold">
                    <span>Total</span>
                    <span>{formatPrice(order.total)}</span>
                  </li>
                </ul>
                <p className="text-sm text-muted-foreground">
                  {order.paymentMethod} · {order.paymentStatus}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
