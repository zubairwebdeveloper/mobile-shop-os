"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setOrderPaidAction, setOrderStatusAction } from "@/app/admin/actions";
import { assignDeviceAction } from "@/app/admin/shop-actions";
import { STATUS_LABELS, nextStatuses } from "@/lib/orders/status";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";

// Order status ke hisaab se badge ka rang.
function StatusBadge({ statusKey }) {
  const cls =
    statusKey === "cancelled" ? "border-destructive/40 text-destructive" : "";
  const variant =
    statusKey === "delivered"
      ? "mint"
      : statusKey === "cancelled"
        ? "outline"
        : "secondary";
  return (
    <Badge variant={variant} className={cls}>
      {STATUS_LABELS[statusKey] ?? statusKey}
    </Badge>
  );
}

// Server action ko try/finally mein chalata hai: throw hone par bhi button "busy" mein atka nahi rehta.
async function run(setBusy, fn) {
  setBusy(true);
  try {
    return await fn();
  } catch {
    toast.error("Something went wrong. Check your connection and try again.");
    return null;
  } finally {
    setBusy(false);
  }
}

function PaymentControl({ order, editable }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    const res = await run(setBusy, () =>
      setOrderPaidAction({ orderId: order.id, paid: !order.isPaid }),
    );
    if (!res) return;
    if (!res.ok) return toast.error(res.error);
    toast.success(order.isPaid ? "Marked unpaid." : "Marked paid.");
    router.refresh();
  }

  return (
    <div className="space-y-1 border-t pt-3 text-sm md:col-span-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{order.paymentMethod}</span>
        <Badge variant={order.isPaid ? "mint" : "secondary"}>
          {order.paymentStatus}
        </Badge>
        {editable && order.statusKey !== "cancelled" && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={toggle}
            disabled={busy}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}{" "}
            {order.isPaid ? "Mark unpaid" : "Mark paid"}
          </Button>
        )}
      </div>
      {order.paymentRef && (
        <p className="text-xs text-muted-foreground">
          Customer reference:{" "}
          <span className="font-mono text-foreground">{order.paymentRef}</span>
        </p>
      )}
    </div>
  );
}

function StatusControl({ order }) {
  const router = useRouter();
  const options = nextStatuses(order.statusKey);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  if (options.length === 0) return <StatusBadge statusKey={order.statusKey} />;

  async function apply() {
    // Cancel karne se stock wapas aata hai, is liye ek baar poochho. Nahi chahiye to agli line hata dein.
    if (
      value === "cancelled" &&
      !window.confirm(`Cancel ${order.reference}? This cannot be undone.`)
    )
      return;
    const res = await run(setBusy, () =>
      setOrderStatusAction({ orderId: order.id, status: value }),
    );
    if (!res) return;
    if (!res.ok) return toast.error(res.error);
    toast.success(`${order.reference} marked ${STATUS_LABELS[value]}.`);
    setValue("");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge statusKey={order.statusKey} />
      <Select value={value} onValueChange={setValue} disabled={busy}>
        <SelectTrigger
          aria-label={`Change status of ${order.reference}`}
          className="w-36"
        >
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
  const canAssign = ["confirmed", "shipped", "delivered"].includes(
    order.statusKey,
  );
  const needed = order.items.reduce((s, i) => s + i.qty, 0);
  const assigned = order.deviceAssignments.length;
  const complete = needed > 0 && assigned >= needed;

  // <form> ki wajah se barcode scanner ka Enter bhi IMEI assign kar deta hai.
  async function assign(e) {
    e.preventDefault();
    if (imei.length !== 15 || busy || complete) return;
    const res = await run(setBusy, () =>
      assignDeviceAction({ orderId: order.id, imei: imei.trim() }),
    );
    if (!res) return;
    if (!res.ok) return toast.error(res.error);
    toast.success("IMEI assigned. Warranty started.");
    setImei("");
    router.refresh();
  }

  return (
    <div className="space-y-2 border-t pt-3 text-sm md:col-span-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-muted-foreground">
          IMEIs assigned: {assigned} of {needed} units
        </p>
        {complete && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
            <CheckCircle2 aria-hidden="true" className="size-3.5" /> All units
            assigned
          </span>
        )}
      </div>
      <div
        className="h-1 overflow-hidden rounded-full bg-muted"
        aria-hidden="true"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
          style={{
            width: `${needed ? Math.min(100, (assigned / needed) * 100) : 0}%`,
          }}
        />
      </div>
      {assigned > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {order.deviceAssignments.map((a) => (
            <li
              key={a.imei}
              className="rounded-md border bg-muted/50 px-2 py-0.5 font-mono text-xs"
            >
              {a.imei}
            </li>
          ))}
        </ul>
      )}
      {canAssign && !complete && (
        <form onSubmit={assign} className="flex flex-wrap items-center gap-2">
          <Input
            value={imei}
            onChange={(e) =>
              setImei(e.target.value.replace(/\D/g, "").slice(0, 15))
            }
            placeholder="Scan / type IMEI"
            inputMode="numeric"
            autoComplete="off"
            aria-label={`IMEI for ${order.reference}`}
            className="w-52 font-mono"
            disabled={busy}
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={imei.length !== 15 || busy}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            Assign IMEI
          </Button>
          {imei.length > 0 && imei.length < 15 && (
            <span className="text-xs text-muted-foreground">
              {15 - imei.length} digits to go
            </span>
          )}
        </form>
      )}
    </div>
  );
}

export function OrdersTable({ orders, editable }) {
  if (orders.length === 0) return null;
  return (
    <ul className="space-y-4">
      {orders.map((o) => {
        const address = [
          o.address?.line,
          o.address?.city,
          [o.address?.province, o.address?.postalCode]
            .filter(Boolean)
            .join(" "),
        ]
          .filter(Boolean)
          .join(", ");
        return (
          <li key={o.id}>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-base">
                    {o.reference}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {formatDate(o.createdAt)}
                    </span>
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/admin/invoice/${encodeURIComponent(o.id)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <FileText className="size-3.5" /> Invoice
                    </Link>
                    {editable ? (
                      <StatusControl order={o} />
                    ) : (
                      <StatusBadge statusKey={o.statusKey} />
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 text-sm md:grid-cols-2">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold">{o.customer?.name}</p>
                  <p className="text-muted-foreground">
                    {o.customer?.phone && (
                      <a
                        href={`tel:${o.customer.phone}`}
                        className="hover:text-foreground hover:underline"
                      >
                        {o.customer.phone}
                      </a>
                    )}
                    {o.customer?.phone && o.customer?.email && " · "}
                    {o.customer?.email && (
                      <a
                        href={`mailto:${o.customer.email}`}
                        className="break-all hover:text-foreground hover:underline"
                      >
                        {o.customer.email}
                      </a>
                    )}
                  </p>
                  {address && (
                    <p className="text-muted-foreground">{address}</p>
                  )}
                  {o.notes && (
                    <p className="text-muted-foreground">Notes: {o.notes}</p>
                  )}
                </div>
                <div>
                  <ul className="space-y-1">
                    {o.items.map((i) => (
                      <li key={i.key} className="flex justify-between gap-3">
                        <span>
                          {i.name}{" "}
                          <span className="text-muted-foreground">
                            {[
                              i.colorName,
                              i.storage ? formatStorage(i.storage) : null,
                            ]
                              .filter(Boolean)
                              .join(" / ")}{" "}
                            &times; {i.qty}
                          </span>
                        </span>
                        <span className="shrink-0">
                          {formatPrice(i.unitPrice * i.qty)}
                        </span>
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
        );
      })}
    </ul>
  );
}
