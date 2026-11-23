"use client";

import { apiUrl } from "@/services/firebase/tenant-path";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Loader2, PackageSearch, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { TRACK_STEPS } from "@/lib/orders/track";
import { STATUS_LABELS } from "@/lib/orders/status";
import { formatDate, formatPrice } from "@/lib/utils/format";

const schema = z.object({
  reference: z.string().trim().min(1, "Enter your order number"),
  phone: z.string().trim().min(1, "Enter your phone number"),
});

function Timeline({ order }) {
  const cancelled = order.statusKey === "cancelled";
  const at = (s) => order.history.find((h) => h.status === s)?.at;
  const current = TRACK_STEPS.indexOf(order.statusKey);
  return (
    <ol className="space-y-4" aria-label="Order progress">
      {(cancelled ? ["pending", "cancelled"] : TRACK_STEPS).map((s, i) => {
        const done = cancelled ? true : i <= current;
        const bad = s === "cancelled";
        return (
          <li key={s} className="flex items-start gap-3">
            <span className={"mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-2 " + (bad ? "border-destructive bg-destructive text-white" : done ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent")}>
              {bad ? <X className="size-4" /> : <Check className="size-4" />}
            </span>
            <div>
              <p className={"font-semibold " + (done ? "" : "text-muted-foreground")}>{STATUS_LABELS[s]}</p>
              {at(s) && <p className="text-xs text-muted-foreground">{formatDate(at(s))}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function TrackClient() {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { reference: "", phone: "" } });

  async function onSubmit(values) {
    setError("");
    setOrder(null);
    try {
      const res = await fetch(apiUrl("/api/track"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const json = await res.json().catch(() => ({}));
      if (!json.ok) return setError(json.error ?? "Could not look up the order.");
      setOrder(json.order);
    } catch {
      setError("Network problem. Check your connection and try again.");
    }
  }

  const field = (name, label, placeholder, description, props = {}) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`tr-${name}`}>{label}</FieldLabel>
          <Input {...field} id={`tr-${name}`} placeholder={placeholder} aria-invalid={fieldState.invalid} {...props} />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PackageSearch className="size-5 text-primary" /> Find your order</CardTitle>
          <CardDescription>You will find the order number in your confirmation and in My account, Orders.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              {field("reference", "Order number", "ZM-20261120-AB12", null, { autoCapitalize: "characters", autoComplete: "off" })}
              {field("phone", "Phone number", "0300 1234567", null, { inputMode: "tel", autoComplete: "tel" })}
              <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="size-4 animate-spin" />} Track order</Button>
            </FieldGroup>
          </form>
          {error && <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      {order && (
        <Card aria-live="polite">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>{order.reference}</CardTitle>
              <Badge variant={order.statusKey === "cancelled" ? "secondary" : "mint"} className={order.statusKey === "cancelled" ? "bg-destructive/10 text-destructive" : ""}>{STATUS_LABELS[order.statusKey]}</Badge>
            </div>
            <CardDescription>Placed {formatDate(order.createdAt)}{order.city && ` · ${order.city}`}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Timeline order={order} />
            <ul className="divide-y rounded-xl border text-sm">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex justify-between gap-3 p-3"><span>{i.name}</span><span className="text-muted-foreground">&times; {i.qty}</span></li>
              ))}
              <li className="flex justify-between gap-3 p-3 font-bold"><span>Total</span><span>{formatPrice(order.total)}</span></li>
            </ul>
            <p className="text-sm text-muted-foreground">{order.paymentMethod} · {order.paymentStatus}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
