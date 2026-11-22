"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setOrderPaidAction, setOrderStatusAction } from "@/app/admin/actions";
import { assignDeviceAction } from "@/app/admin/shop-actions";
import { STATUS_LABELS, nextStatuses } from "@/lib/orders/status";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";

function PaymentControl({ order, editable }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const res = await setOrderPaidAction({ orderId: order.id, paid: !order.isPaid });
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(order.isPaid ? "Marked unpaid." : "Marked paid.");
    router.refresh();
  }
  return (
    <div className="space-y-1 border-t pt-3 text-sm md:col-span-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{order.paymentMethod}</span>
        <Badge variant={order.isPaid ? "mint" : "secondary"}>{order.paymentStatus}</Badge>
        {editable && order.statusKey !== "cancelled" && (
          <Button type="button" size="sm" variant="outline" onClick={toggle} disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />} {order.isPaid ? "Mark unpaid" : "Mark paid"}
          </Button>
        )}
      </div>
      {order.paymentRef && <p className="text-xs text-muted-foreground">Customer reference: <span className="font-mono text-foreground">{order.paymentRef}</span></p>}
    </div>
  );
}

function StatusControl({ order }) {
  const router = useRouter();
  const options = nextStatuses(order.statusKey);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  if (options.length === 0) return <Badge variant="secondary">{STATUS_LABELS[order.statusKey]}</Badge>;

  async function apply() {
    setBusy(true);
    const res = await setOrderStatusAction({ orderId: order.id, status: value });
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(`${order.reference} marked ${STATUS_LABELS[value]}.`);
    setValue("");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="secondary">{STATUS_LABELS[order.statusKey]}</Badge>
      <Select value={value} onValueChange={setValue} disabled={busy}>
        <SelectTrigger aria-label={`Change status of ${order.reference}`} className="w-36">
          <SelectValue placeholder="Move to..." />
        </SelectTrigger>
        <SelectContent>
          {options.map((s) => (
            <SelectItem key={s} value={s}>
              {STATUS_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="button" size="sm" onClick={apply} disabled={!value || busy}>
        {busy && <Loader2 className="size-4 animate-spin" />}
        Apply
      </Button>
    </div>
  );
}

function AssignDevice({ order }) {
  const router = useRouter();
  const [imei, setImei] = useState("");
  const [busy, setBusy] = useState(false);
  const canAssign = ["confirmed", "shipped", "delivered"].includes(order.statusKey);
  const needed = order.items.reduce((s, i) => s + i.qty, 0);

  async function assign() {
    setBusy(true);
    const res = await assignDeviceAction({ orderId: order.id, imei: imei.trim() });
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success("IMEI assigned. Warranty started.");
    setImei("");
    router.refresh();
  }

  return (
    <div className="space-y-2 border-t pt-3 text-sm md:col-span-2">
      <p className="text-xs font-semibold text-muted-foreground">
        IMEIs assigned: {order.deviceAssignments.length} of {needed} units
      </p>
      {order.deviceAssignments.length > 0 && (
        <p className="font-mono text-xs">{order.deviceAssignments.map((a) => a.imei).join(", ")}</p>
      )}
      {canAssign && (
        <div className="flex flex-wrap items-center gap-2">
          <Input value={imei} onChange={(e) => setImei(e.target.value.replace(/\D/g, "").slice(0, 15))} placeholder="Scan / type IMEI" inputMode="numeric" aria-label={`IMEI for ${order.reference}`} className="w-52 font-mono" disabled={busy} />
          <Button type="button" size="sm" variant="outline" onClick={assign} disabled={imei.length !== 15 || busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            Assign IMEI
          </Button>
        </div>
      )}
    </div>
  );
}

export function OrdersTable({ orders, editable }) {
  if (orders.length === 0) return null;
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o.id}>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-base">
                  {o.reference}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">{formatDate(o.createdAt)}</span>
                </CardTitle>
                <div className="flex flex-wrap items-center gap-3">
                  <Link href={`/admin/invoice/${encodeURIComponent(o.id)}`} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                    <FileText className="size-3.5" /> Invoice
                  </Link>
                  {editable ? <StatusControl order={o} /> : <Badge variant="secondary">{STATUS_LABELS[o.statusKey]}</Badge>}
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm md:grid-cols-2">
              <div className="space-y-0.5">
                <p className="font-semibold">{o.customer?.name}</p>
                <p className="text-muted-foreground">{o.customer?.phone} &middot; {o.customer?.email}</p>
                <p className="text-muted-foreground">
                  {o.address?.line}, {o.address?.city}, {o.address?.province} {o.address?.postalCode}
                </p>
                {o.notes && <p className="text-muted-foreground">Notes: {o.notes}</p>}
              </div>
              <div>
                <ul className="space-y-1">
                  {o.items.map((i) => (
                    <li key={i.key} className="flex justify-between gap-3">
                      <span>
                        {i.name}{" "}
                        <span className="text-muted-foreground">
                          {[i.colorName, i.storage ? formatStorage(i.storage) : null].filter(Boolean).join(" / ")} &times; {i.qty}
                        </span>
                      </span>
                      <span>{formatPrice(i.unitPrice * i.qty)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 flex justify-between border-t pt-2 font-bold">
                  <span>Total · {o.paymentStatus}</span>
                  <span>{formatPrice(o.totals?.total)}</span>
                </p>
              </div>
              <PaymentControl order={o} editable={editable} />
              {editable && <AssignDevice order={o} />}
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
