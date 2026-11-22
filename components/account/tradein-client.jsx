"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { accountAction } from "@/lib/account/client";
import { TRADEIN_LABELS } from "@/lib/shop/tradein-status";
import { tradeInSchema } from "@/lib/validations/account";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { listMyTradeIns } from "@/services/firebase/account";

const CONDITIONS = [
  ["like_new", "Like new"],
  ["good", "Good (light wear)"],
  ["fair", "Fair (visible wear)"],
  ["poor", "Poor (cracks / faults)"],
];
const num = (v) => (v === "" ? undefined : Number(v));

function TradeInForm({ onSent }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(tradeInSchema),
    defaultValues: { brand: "", model: "", storage: undefined, condition: "good", imei: "", hasBox: false, notes: "", expectedPrice: undefined, phone: "" },
  });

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

  const text = (name, label, props = {}) => (
    <Controller name={name} control={control} render={({ field, fieldState }) => (
      <Field data-invalid={fieldState.invalid}>
        <FieldLabel htmlFor={`ti-${name}`}>{label}</FieldLabel>
        {props.multiline ? (
          <Textarea {...field} id={`ti-${name}`} rows={3} maxLength={300} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
        ) : props.numeric ? (
          <Input id={`ti-${name}`} inputMode="numeric" value={field.value ?? ""} onChange={(e) => field.onChange(num(e.target.value))} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
        ) : (
          <Input {...field} value={field.value ?? ""} id={`ti-${name}`} aria-invalid={fieldState.invalid} disabled={isSubmitting} {...props} />
        )}
        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
      </Field>
    )} />
  );

  return (
    <Card className="h-fit">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className="text-base">Trade in your phone</CardTitle>
          <CardDescription>Tell us about your phone. The final offer is made after our team reviews it.</CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            {text("brand", "Brand")}
            {text("model", "Model")}
            {text("storage", "Storage (GB, optional)", { numeric: true })}
            <Controller name="condition" control={control} render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="ti-condition">Condition</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                  <SelectTrigger id="ti-condition"><SelectValue /></SelectTrigger>
                  <SelectContent>{CONDITIONS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            )} />
            {text("imei", "IMEI (optional)", { inputMode: "numeric", maxLength: 15 })}
            {text("expectedPrice", "Expected price in Rs. (optional)", { numeric: true })}
            {text("phone", "Your mobile number", { type: "tel", placeholder: "0300 1234567" })}
            {text("notes", "Notes (optional)", { multiline: true })}
            <Controller name="hasBox" control={control} render={({ field }) => (
              <Field orientation="horizontal">
                <Checkbox id="ti-box" checked={field.value} onCheckedChange={field.onChange} disabled={isSubmitting} />
                <FieldLabel htmlFor="ti-box" className="font-normal">I have the box and accessories</FieldLabel>
              </Field>
            )} />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />} Request offer
            </Button>
          </FieldGroup>
        </CardContent>
      </form>
    </Card>
  );
}

export function TradeInClient() {
  const { user } = useAuth();
  const { status, data, reload } = useOwnData(() => listMyTradeIns(user.uid), [user.uid]);

  async function respond(tradeInId, decision) {
    try {
      await accountAction("tradein-respond", { tradeInId, decision });
      toast.success(decision === "accept" ? "Offer accepted. Visit the shop with your phone." : "Offer declined.");
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div>
        {status === "loading" && <LoadingList />}
        {status === "error" && <LoadError />}
        {status === "ready" && (
          <ul className="space-y-4">
            {data.length === 0 && <li className="text-sm text-muted-foreground">No trade-in requests yet.</li>}
            {data.map((t) => (
              <li key={t.id}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                      {t.brand} {t.model}
                      <Badge variant="secondary">{TRADEIN_LABELS[t.statusKey] ?? t.statusKey}</Badge>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">{t.reference} · {t.createdAt ? formatDate(t.createdAt) : ""}</p>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    {t.offer != null && (
                      <p>
                        Our offer: <span className="text-lg font-bold">{formatPrice(t.offer)}</span>
                        {t.offerNote && <span className="block text-xs text-muted-foreground">{t.offerNote}</span>}
                      </p>
                    )}
                    {t.statusKey === "offered" && (
                      <div className="flex gap-2">
                        <Button type="button" size="sm" onClick={() => respond(t.id, "accept")}>Accept offer</Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => respond(t.id, "decline")}>Decline</Button>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">The final price is confirmed after the shop inspects your phone.</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
      <TradeInForm onSent={reload} />
    </div>
  );
}
