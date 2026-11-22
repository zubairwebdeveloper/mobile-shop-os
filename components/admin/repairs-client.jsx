"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TextField } from "@/components/admin/form-fields";
import { createRepairAction, updateRepairStatusAction } from "@/app/admin/shop-actions";
import { REPAIR_LABELS, nextRepairStatuses } from "@/lib/shop/repair-status";
import { repairCreateSchema } from "@/lib/validations/shop";
import { formatDate, formatPrice } from "@/lib/utils/format";

function StatusControl({ repair }) {
  const router = useRouter();
  const options = nextRepairStatuses(repair.statusKey);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [charge, setCharge] = useState("");
  const [busy, setBusy] = useState(false);

  if (options.length === 0) return null;

  async function apply() {
    setBusy(true);
    const payload = { repairId: repair.id, status, note };
    if (status === "delivered" && charge !== "") payload.charge = Number(charge);
    const res = await updateRepairStatusAction(payload);
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(`${repair.reference}: ${REPAIR_LABELS[status]}`);
    setStatus("");
    setNote("");
    setCharge("");
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Select value={status} onValueChange={setStatus} disabled={busy}>
        <SelectTrigger aria-label={`Change status of ${repair.reference}`} className="w-44">
          <SelectValue placeholder="Move to..." />
        </SelectTrigger>
        <SelectContent>
          {options.map((s) => (
            <SelectItem key={s} value={s}>{REPAIR_LABELS[s]}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" aria-label="Status note" className="w-48" disabled={busy} />
      {status === "delivered" && !repair.warrantyClaim && (
        <Input value={charge} onChange={(e) => setCharge(e.target.value.replace(/\D/g, ""))} placeholder={`Charge (est. ${repair.estimate})`} aria-label="Final charge" inputMode="numeric" className="w-40" disabled={busy} />
      )}
      <Button type="button" size="sm" onClick={apply} disabled={!status || busy}>
        {busy && <Loader2 className="size-4 animate-spin" />}
        Apply
      </Button>
    </div>
  );
}

export function RepairsClient({ repairs, editable }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(repairCreateSchema),
    defaultValues: { customerName: "", phone: "", deviceModel: "", imei: "", issue: "", estimate: 0 },
  });

  async function onSubmit(values) {
    const res = await createRepairAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Repair request created.");
    reset();
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <ul className="space-y-4">
        {repairs.length === 0 && <li className="text-sm text-muted-foreground">No repair requests yet.</li>}
        {repairs.map((r) => (
          <li key={r.id}>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    {r.reference}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">{r.createdAt ? formatDate(r.createdAt) : ""}</span>
                  </CardTitle>
                  <span className="flex gap-2">
                    {r.warrantyClaim && <Badge variant="mint">Under warranty</Badge>}
                    <Badge variant="secondary">{REPAIR_LABELS[r.statusKey]}</Badge>
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <span className="font-semibold">{r.customerName}</span> · {r.phone}
                </p>
                <p>
                  {r.deviceModel}
                  {r.imei && <span className="ml-2 font-mono text-xs text-muted-foreground">{r.imei}</span>}
                </p>
                <p className="text-muted-foreground">{r.issue}</p>
                <p>
                  Estimate {formatPrice(r.estimate)}
                  {r.statusKey === "delivered" && <span className="ml-2 font-semibold">· Charged {formatPrice(r.charge)}</span>}
                </p>
                <ol className="space-y-0.5 border-t pt-2 text-xs text-muted-foreground" aria-label="Status history">
                  {r.history.map((h, i) => (
                    <li key={i}>
                      {h.at ? formatDate(h.at) : ""} · {REPAIR_LABELS[h.status] ?? h.status}
                      {h.note ? ` · ${h.note}` : ""}
                    </li>
                  ))}
                </ol>
                {editable && <StatusControl repair={r} />}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {editable && (
        <Card className="h-fit">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <CardHeader>
              <CardTitle className="text-base">New repair request</CardTitle>
              <CardDescription>A valid IMEI sold by this shop is checked for warranty automatically.</CardDescription>
            </CardHeader>
            <CardContent className="mt-4">
              <FieldGroup>
                <TextField control={control} name="customerName" label="Customer name" disabled={isSubmitting} />
                <TextField control={control} name="phone" label="Mobile number" type="tel" placeholder="0300 1234567" disabled={isSubmitting} />
                <TextField control={control} name="deviceModel" label="Device model" disabled={isSubmitting} />
                <TextField control={control} name="imei" label="IMEI (optional)" inputMode="numeric" maxLength={15} disabled={isSubmitting} />
                <TextField control={control} name="issue" label="Issue" multiline disabled={isSubmitting} />
                <TextField control={control} name="estimate" label="Estimate (Rs.)" numeric disabled={isSubmitting} />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                  Create request
                </Button>
              </FieldGroup>
            </CardContent>
          </form>
        </Card>
      )}
    </div>
  );
}
