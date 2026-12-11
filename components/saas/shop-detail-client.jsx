"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  addDomainAction,
  deleteShopAction,
  exportShopAction,
  extendTrialAction,
  recordPaymentAction,
  removeDomainAction,
  setPlanAction,
  setStatusAction,
  updateProfileAction,
} from "@/app/saas/actions";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PLAN_IDS, PLANS } from "@/lib/saas/plans";
import { shopBase } from "@/lib/tenant/path-mode";
import {
  tenantPaymentSchema,
  tenantProfileSchema,
} from "@/lib/validations/tenant";
import { CountUp } from "@/components/animations/count-up";
import { Reveal } from "@/components/animations/reveal";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { cn } from "@/lib/utils";

const TONE = {
  active: "default",
  trial: "secondary",
  suspended: "destructive",
};
const day = (iso) => (iso ? iso.slice(0, 10) : "-");
const money = (n) => `Rs. ${Number(n).toLocaleString("en-PK")}`;
const num = (v) => (v === "" ? Number.NaN : Number(v));

function Row({ label, children }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{children}</span>
    </div>
  );
}

// Underline + sliding arrow wala link/button.
const arrowCls =
  "group/aw inline-flex items-center gap-1 text-sm font-semibold text-primary";
function Underline() {
  return (
    <span
      aria-hidden="true"
      className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/aw:scale-x-100"
    />
  );
}
function ArrowAnchor({ href, children }) {
  return (
    <Link className={arrowCls} href={href} target="_blank" rel="noreferrer">
      <span className="relative">
        {children}
        <Underline />
      </span>
      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/aw:translate-x-1" />
    </Link>
  );
}

// Usage tile: ginti animate + limit ke muqable bar (limit > 0 ho to).
function UsageTile({ label, value, limit }) {
  const pct =
    limit > 0 ? Math.min(100, Math.round((value / limit) * 100)) : null;
  const hot = pct !== null && pct >= 90;
  return (
    <Tilt3D className="rounded-xl" max={5}>
      <Card className="h-full gap-1 py-4">
        <CardHeader className="pb-0">
          <CardDescription>{label}</CardDescription>
          <CardTitle className="text-2xl">
            <CountUp value={Number(value) || 0} />
            {limit > 0 && (
              <span className="text-sm font-medium text-muted-foreground">
                {" "}
                / {limit.toLocaleString("en-PK")}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        {pct !== null && (
          <CardContent>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${label} used`}
            >
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700",
                  hot ? "bg-destructive" : "bg-primary",
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
          </CardContent>
        )}
      </Card>
    </Tilt3D>
  );
}

function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function run(fn, input, ok) {
    setBusy(true);
    const res = await fn(input);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return res;
    }
    if (ok) toast.success(ok);
    router.refresh();
    return res;
  }
  return { run, busy, router };
}

function ProfileCard({ tenant }) {
  const { router } = useRun();
  const b = tenant.branding ?? {};
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(tenantProfileSchema),
    defaultValues: {
      tenantId: tenant.id,
      name: tenant.name,
      ownerEmail: tenant.ownerEmail ?? "",
      phone: b.contact?.phone ?? "",
      contactEmail: b.contact?.email ?? "",
      whatsapp: b.whatsapp ?? "",
      address: b.contact?.address ?? "",
    },
  });
  async function onSubmit(values) {
    const res = await updateProfileAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Shop profile saved.");
    router.refresh();
  }
  const f = (name, label, type = "text") => (
    <Controller
      key={name}
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`sp-${name}`}>{label}</FieldLabel>
          <Input
            {...field}
            id={`sp-${name}`}
            type={type}
            aria-invalid={fieldState.invalid}
            disabled={isSubmitting}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Shop profile</CardTitle>
        <CardDescription>
          Name and contact details shown on the shop&apos;s storefront.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              {f("name", "Shop name")}
              {f("ownerEmail", "Owner email (record only)", "email")}
              {f("phone", "Phone")}
              {f("whatsapp", "WhatsApp number")}
              {f("contactEmail", "Public contact email", "email")}
              {f("address", "Address")}
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95"
                disabled={isSubmitting}
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}{" "}
                Save profile
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

function PaymentCard({ tenant, payments }) {
  const { router } = useRun();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(tenantPaymentSchema),
    defaultValues: {
      tenantId: tenant.id,
      plan: tenant.plan === "starter" ? "growth" : tenant.plan,
      months: 1,
      amount:
        PLANS[tenant.plan === "starter" ? "growth" : tenant.plan].pricePkr,
      method: "bank",
      note: "",
    },
  });
  async function onSubmit(values) {
    const res = await recordPaymentAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Payment recorded and plan extended.");
    reset(values);
    router.refresh();
  }
  const sel = (name, label, options) => (
    <Controller
      key={name}
      name={name}
      control={control}
      render={({ field }) => (
        <Field>
          <FieldLabel htmlFor={`pay-${name}`}>{label}</FieldLabel>
          <select
            id={`pay-${name}`}
            className="border-input bg-background h-9 rounded-md border px-2"
            value={field.value}
            onChange={field.onChange}
            disabled={isSubmitting}
          >
            {options.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
      )}
    />
  );
  const numf = (name, label) => (
    <Controller
      key={name}
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`pay-${name}`}>{label}</FieldLabel>
          <Input
            id={`pay-${name}`}
            inputMode="numeric"
            value={Number.isNaN(field.value) ? "" : field.value}
            onChange={(e) => field.onChange(num(e.target.value))}
            aria-invalid={fieldState.invalid}
            disabled={isSubmitting}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Billing</CardTitle>
        <CardDescription>
          Record a payment you received. The plan is switched on and the
          paid-until date is extended automatically.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-3">
              {sel(
                "plan",
                "Plan",
                PLAN_IDS.map((p) => [
                  p,
                  `${PLANS[p].name} (${money(PLANS[p].pricePkr)}/mo)`,
                ]),
              )}
              {numf("months", "Months")}
              {numf("amount", "Amount received (Rs.)")}
              {sel("method", "Method", [
                ["bank", "Bank transfer"],
                ["easypaisa", "Easypaisa"],
                ["jazzcash", "JazzCash"],
                ["cash", "Cash"],
                ["other", "Other"],
              ])}
              <Controller
                name="note"
                control={control}
                render={({ field }) => (
                  <Field className="sm:col-span-2">
                    <FieldLabel htmlFor="pay-note">Note (optional)</FieldLabel>
                    <Input {...field} id="pay-note" disabled={isSubmitting} />
                  </Field>
                )}
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95"
                disabled={isSubmitting}
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}{" "}
                Record payment
              </Button>
            </div>
          </FieldGroup>
        </form>
        {payments.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Months</TableHead>
                <TableHead>Method</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{day(p.createdAt)}</TableCell>
                  <TableCell>{PLANS[p.plan]?.name ?? p.plan}</TableCell>
                  <TableCell>{p.months}</TableCell>
                  <TableCell>
                    {p.method}
                    {p.note ? ` - ${p.note}` : ""}
                  </TableCell>
                  <TableCell className="text-right">
                    {money(p.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function DomainsCard({ tenant, rootDomain }) {
  const { run, busy } = useRun();
  const [domain, setDomain] = useState("");
  return (
    <Card>
      <CardHeader>
        <CardTitle>Domains</CardTitle>
        <CardDescription>
          The shop&apos;s own address is permanent. Custom domains must point to
          this platform (DNS) before you connect them.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="space-y-1 text-sm">
          <li>
            <span className="font-mono">{shopBase(tenant.slug)}</span>{" "}
            <Badge variant="secondary">store link (active)</Badge>
          </li>
          <li className="text-muted-foreground">
            {tenant.slug}.{rootDomain}{" "}
            <Badge variant="outline">
              subdomain - needs your own wildcard domain
            </Badge>
          </li>
          {tenant.domains
            .filter((d) => d !== `${tenant.slug}.${rootDomain}`)
            .map((d) => (
              <li key={d} className="flex items-center gap-2">
                {d}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    run(
                      removeDomainAction,
                      { tenantId: tenant.id, domain: d },
                      "Domain removed.",
                    )
                  }
                >
                  Remove
                </Button>
              </li>
            ))}
        </ul>
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm">
            Add custom domain
            <Input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="shop.example.com"
              disabled={busy}
              className="w-64"
            />
          </label>
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !domain}
            onClick={async () => {
              const r = await run(
                addDomainAction,
                { tenantId: tenant.id, domain },
                "Domain connected.",
              );
              if (r.ok) setDomain("");
            }}
          >
            Connect
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DangerCard({ tenant }) {
  const { run, busy, router } = useRun();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");

  async function download() {
    const res = await run(exportShopAction, { tenantId: tenant.id });
    if (!res.ok) return;
    const blob = new Blob([res.data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tenant.slug}-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export downloaded.");
  }
  async function del() {
    const res = await run(deleteShopAction, { tenantId: tenant.id, confirm });
    if (res.ok) {
      toast.success("Shop deleted.");
      router.replace("/platform");
    }
  }
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle>Data and danger zone</CardTitle>
        <CardDescription>
          Download a full backup before deleting. Deleting removes every
          product, order, customer record and staff entry of this shop for good.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={download} disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />} Download all
          data (JSON)
        </Button>
        <Button
          variant="destructive"
          onClick={() => setOpen(true)}
          disabled={busy}
        >
          Delete shop
        </Button>
      </CardContent>
      {open && (
        <Dialog open onOpenChange={(o) => !o && !busy && setOpen(false)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete {tenant.name}?</DialogTitle>
              <DialogDescription>
                This cannot be undone. Type{" "}
                <span className="font-mono font-semibold">{tenant.id}</span> to
                confirm.
              </DialogDescription>
            </DialogHeader>
            <Input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-label="Type the shop address to confirm"
              autoComplete="off"
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setOpen(false)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={del}
                disabled={busy || confirm !== tenant.id}
              >
                {busy && <Loader2 className="size-4 animate-spin" />} Delete
                forever
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}

export function ShopDetailClient({ detail, rootDomain }) {
  const { tenant, plan_, usage, staff, payments } = detail;
  const { run, busy } = useRun();
  const [plan, setPlan] = useState(tenant.plan);
  const [paidUntil, setPaidUntil] = useState(
    tenant.paidUntil ? tenant.paidUntil.slice(0, 10) : "",
  );
  const storePath = shopBase(tenant.slug);
  const adminPath = `${storePath}/admin/login`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${storePath}`,
      );
      toast.success("Store link copied.");
    } catch {
      toast.error("Could not copy. Copy the address manually.");
    }
  }
  const limits = plan_.limits ?? { staff: 0, ordersPerMonth: 0 };

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <Link
          href="/platform"
          className="group/aw inline-flex items-center gap-1 text-sm font-semibold text-primary"
        >
          <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover/aw:-translate-x-1" />
          <span className="relative">
            All shops
            <Underline />
          </span>
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
            {tenant.name}{" "}
            <Badge variant={TONE[tenant.status] ?? "secondary"}>
              {tenant.status}
            </Badge>
          </h1>
          <div className="flex flex-wrap gap-4 text-sm">
            <ArrowAnchor href={storePath}>Open shop</ArrowAnchor>
            <ArrowAnchor href={adminPath}>Open shop admin</ArrowAnchor>
            <button type="button" className={arrowCls} onClick={copyLink}>
              <span className="relative">
                Copy store link
                <Underline />
              </span>
            </button>
          </div>
        </div>
      </div>

      <section
        aria-label="Usage"
        className="grid grid-cols-2 gap-3 md:grid-cols-4"
      >
        <UsageTile label="Products" value={usage.products} />
        <UsageTile
          label="Orders this month"
          value={usage.ordersThisMonth}
          limit={limits.ordersPerMonth}
        />
        <UsageTile label="Staff" value={usage.staff} limit={limits.staff} />
        <UsageTile label="Reviews" value={usage.reviews} />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <Row label="Store link">
            <span className="font-mono">{storePath}</span>
          </Row>
          <Row label="Created">{day(tenant.createdAt)}</Row>
          <Row label="Plan now">
            {plan_.effectiveId ? PLANS[plan_.effectiveId]?.name : "Suspended"}
            {plan_.trial ? ` (trial, ${plan_.daysLeft} days left)` : ""}
            {plan_.expired ? " (expired, on Starter limits)" : ""}
          </Row>
          <Row label="Trial ends">{day(tenant.trialEndsAt)}</Row>
          <Row label="Paid until">{day(tenant.paidUntil)}</Row>
          <Row label="Products">{usage.products}</Row>
          <Row label="Orders">
            {usage.orders} total, {usage.ordersThisMonth} /{" "}
            {limits.ordersPerMonth} this month
          </Row>
          <Row label="Staff">
            {usage.staff} / {limits.staff}
          </Row>
          <Row label="Reviews">{usage.reviews}</Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Status and plan</CardTitle>
          <CardDescription>
            Suspending takes the storefront and admin offline immediately
            (cached for up to 15 seconds).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {tenant.status === "suspended" ? (
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  run(
                    setStatusAction,
                    { tenantId: tenant.id, status: "active" },
                    "Shop activated.",
                  )
                }
              >
                Activate
              </Button>
            ) : (
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  run(
                    setStatusAction,
                    { tenantId: tenant.id, status: "suspended" },
                    "Shop suspended.",
                  )
                }
              >
                Suspend
              </Button>
            )}
            {[7, 14].map((d) => (
              <Button
                key={d}
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(
                    extendTrialAction,
                    { tenantId: tenant.id, days: d },
                    `Trial extended by ${d} days.`,
                  )
                }
              >
                Extend trial +{d} days
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-sm">
              Plan (without payment)
              <select
                className="border-input bg-background h-9 rounded-md border px-2"
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                disabled={busy}
              >
                {PLAN_IDS.map((p) => (
                  <option key={p} value={p}>
                    {PLANS[p].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Paid until (empty = no expiry)
              <Input
                type="date"
                value={paidUntil}
                onChange={(e) => setPaidUntil(e.target.value)}
                disabled={busy}
                className="w-44"
              />
            </label>
            <Button
              size="sm"
              className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95"
              disabled={busy}
              onClick={() =>
                run(
                  setPlanAction,
                  { tenantId: tenant.id, plan, paidUntil },
                  "Plan updated.",
                )
              }
            >
              Save plan
            </Button>
          </div>
        </CardContent>
      </Card>

      <Reveal y={16}>
        <ProfileCard tenant={tenant} />
      </Reveal>
      <Reveal y={16}>
        <PaymentCard tenant={tenant} payments={payments} />
      </Reveal>
      <Reveal y={16}>
        <DomainsCard tenant={tenant} rootDomain={rootDomain} />
      </Reveal>

      <Card>
        <CardHeader>
          <CardTitle>Shop staff</CardTitle>
          <CardDescription>
            Staff are managed by the shop owner inside the shop admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {staff.length === 0 ? (
            <p className="text-sm text-muted-foreground">No staff.</p>
          ) : (
            <ul className="divide-y text-sm">
              {staff.map((s) => (
                <li
                  key={s.uid}
                  className="flex flex-wrap justify-between gap-2 py-2"
                >
                  <span>
                    {s.displayName || s.email}{" "}
                    <span className="text-muted-foreground">({s.email})</span>
                  </span>
                  <span>
                    {s.role}{" "}
                    {!s.active && <Badge variant="destructive">disabled</Badge>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Reveal y={16}>
        <DangerCard tenant={tenant} />
      </Reveal>
    </main>
  );
}
