"use client";

import { useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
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

function BookForm({ user, defaults, onBooked }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(repairBookSchema),
    defaultValues: { customerName: user.displayName ?? "", phone: "", deviceModel: defaults.model, imei: defaults.imei, issue: "" },
  });

  async function onSubmit(values) {
    try {
      const res = await accountAction("repair-book", values);
      toast.success(res?.warrantyClaim ? "Booked. This repair is covered by your warranty." : "Repair booked. Bring your device to the shop.");
      reset({ ...values, deviceModel: "", imei: "", issue: "" });
      onBooked();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const field = (name, label, props = {}, description) => (
    <Controller name={name} control={control} render={({ field, fieldState }) => (
      <Field data-invalid={fieldState.invalid}>
        <FieldLabel htmlFor={`rb-${name}`}>{label}</FieldLabel>
        {props.multiline ? (
          <Textarea {...field} id={`rb-${name}`} rows={3} maxLength={400} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
        ) : (
          <Input {...field} id={`rb-${name}`} aria-invalid={fieldState.invalid} disabled={isSubmitting} {...props} />
        )}
        {description && <FieldDescription>{description}</FieldDescription>}
        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
      </Field>
    )} />
  );

  return (
    <Card className="h-fit">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className="text-base">Book a repair</CardTitle>
          <CardDescription>The shop confirms when it receives your device. We will notify you at each step.</CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            {field("customerName", "Your name", { autoComplete: "name" })}
            {field("phone", "Mobile number", { type: "tel", placeholder: "0300 1234567", autoComplete: "tel" })}
            {field("deviceModel", "Device model")}
            {field("imei", "IMEI (optional)", { inputMode: "numeric", maxLength: 15 }, "Dial *#06# to see it. Needed to check your warranty.")}
            {field("issue", "What is wrong?", { multiline: true })}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />} Book repair
            </Button>
          </FieldGroup>
        </CardContent>
      </form>
    </Card>
  );
}

export function RepairsClient() {
  const { user } = useAuth();
  const params = useSearchParams();
  const { status, data, reload } = useOwnData(() => listMyRepairs(user.uid), [user.uid]);
  const defaults = { model: params.get("model") ?? "", imei: params.get("imei") ?? "" };

  async function cancel(repairId) {
    try {
      await accountAction("repair-cancel", { repairId });
      toast.success("Repair booking cancelled.");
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
            {data.length === 0 && <li className="text-sm text-muted-foreground">No repairs yet.</li>}
            {data.map((r) => (
              <li key={r.id}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                      {r.reference}
                      <span className="flex gap-2">
                        {r.warrantyClaim && <Badge variant="mint">Under warranty</Badge>}
                        <Badge variant="secondary">{REPAIR_LABELS[r.statusKey] ?? r.statusKey}</Badge>
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p className="font-semibold">{r.deviceModel}</p>
                    <p className="text-muted-foreground">{r.issue}</p>
                    {r.estimate > 0 && <p>Estimate {formatPrice(r.estimate)}{r.statusKey === "delivered" && <span className="ml-2 font-semibold">· Charged {formatPrice(r.charge)}</span>}</p>}
                    <ol className="space-y-0.5 border-t pt-2 text-xs text-muted-foreground" aria-label="Progress">
                      {r.history.map((h, i) => (
                        <li key={i}>{h.at ? formatDate(h.at) : ""} · {REPAIR_LABELS[h.status] ?? h.status}{h.note ? ` · ${h.note}` : ""}</li>
                      ))}
                    </ol>
                    {r.statusKey === "requested" && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => cancel(r.id)}>Cancel booking</Button>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
      <BookForm key={`${defaults.model}|${defaults.imei}`} user={user} defaults={defaults} onBooked={reload} />
    </div>
  );
}
