"use client";

import { apiUrl } from "@/services/firebase/tenant-path";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Loader2, Upload } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { PAYMENT_METHODS } from "@/lib/payments/methods";
import { THEMES, THEME_IDS } from "@/lib/theme/presets";
import { formatPrice } from "@/lib/utils/format";
import {
  saveInstallmentsAction,
  saveAppearanceAction,
  savePaymentsAction,
  saveBrandingAction,
} from "@/app/admin/settings-actions";

const FIELDS = [
  ["name", "Shop name", "text"],
  ["shortName", "Short name (header logo, optional)", "text"],
  ["tagline", "Tagline", "text"],
  ["description", "Short description", "textarea"],
  ["phone", "Phone", "text"],
  ["email", "Contact email", "text"],
  [
    "whatsapp",
    "WhatsApp number",
    "text",
    "With country code, e.g. 923001234567",
  ],
  ["address", "Address", "text"],
];

const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const LOGO_MAX_BYTES = 2 * 1024 * 1024;

// Chaaron forms ka common save: error handle, kamyabi par form ko "saved" state mein reset (taake Save button dobara band ho jaye).
async function submitSettings(action, values, message, { router, reset }) {
  try {
    const res = await action(values);
    if (!res?.ok)
      return toast.error(res?.error ?? "Could not save. Try again.");
    toast.success(message);
    reset(values);
    router.refresh();
  } catch {
    toast.error("Could not save. Check your connection and try again.");
  }
}

function Meter({ label, used, max }) {
  const unlimited = !Number.isFinite(max) || max < 0;
  const pct =
    !unlimited && max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  const near = pct >= 90;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-medium tabular-nums">
          {unlimited ? `${used} / Unlimited` : `${used} / ${max}`}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={label}
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={unlimited ? undefined : max}
      >
        <div
          className={
            (near ? "bg-destructive" : "bg-primary") +
            " h-full transition-[width] duration-500 motion-reduce:transition-none"
          }
          style={{ width: `${pct}%` }}
        />
      </div>
      {near && (
        <p className="text-xs font-semibold text-destructive">
          {pct >= 100 ? "Limit reached." : "Almost at your limit."} Contact the
          platform owner to upgrade.
        </p>
      )}
    </div>
  );
}

export function SettingsClient({
  site,
  plan,
  usage,
  payments,
  installments,
  appearance,
  editable,
}) {
  const router = useRouter();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm({ defaultValues: { ...site, logo: site.logo ?? "" } });
  const logo = watch("logo");

  async function upload(file) {
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type))
      return toast.error("Use a PNG, JPG or WebP image.");
    if (file.size > LOGO_MAX_BYTES)
      return toast.error("That image is larger than 2 MB. Pick a smaller one.");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(apiUrl("/api/admin/upload"), {
        method: "POST",
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (!json.ok) return toast.error(json.error ?? "Upload failed.");
      setValue("logo", json.url, { shouldDirty: true });
      toast.success("Logo uploaded. Save changes to apply it.");
    } catch {
      toast.error("Upload failed. Check your connection.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const onSubmit = (values) =>
    submitSettings(
      saveBrandingAction,
      values,
      "Settings saved. Storefront updates within a few seconds.",
      { router, reset },
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Shop branding</CardTitle>
            <CardDescription>
              Name, logo and contact details shown on your storefront.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!editable && (
              <p
                role="note"
                className="mb-4 rounded-xl border border-dashed p-3 text-sm text-muted-foreground"
              >
                Firebase Admin is not configured, so settings are read-only.
              </p>
            )}
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup>
                <Controller
                  name="logo"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="st-logo">Logo</FieldLabel>
                      <div className="flex flex-wrap items-center gap-3">
                        {logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={logo}
                            alt="Logo preview"
                            className="size-14 rounded-xl border bg-white object-contain"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="grid size-14 place-items-center rounded-xl border border-dashed text-xs text-muted-foreground">
                            None
                          </div>
                        )}
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          id="st-logo"
                          placeholder="https://… (or upload)"
                          className="min-w-0 flex-1"
                          disabled={!editable || isSubmitting}
                        />
                        <input
                          ref={fileRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          aria-label="Upload logo"
                          onChange={(e) => upload(e.target.files?.[0])}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          disabled={!editable || uploading}
                          onClick={() => fileRef.current?.click()}
                        >
                          {uploading ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Upload className="size-4" />
                          )}{" "}
                          Upload
                        </Button>
                      </div>
                      <FieldDescription>
                        PNG, JPG or WebP, under 2 MB. Square works best.
                      </FieldDescription>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                {FIELDS.map(([name, label, type, hint]) => (
                  <Controller
                    key={name}
                    name={name}
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={`st-${name}`}>{label}</FieldLabel>
                        {type === "textarea" ? (
                          <Textarea
                            {...field}
                            value={field.value ?? ""}
                            id={`st-${name}`}
                            rows={3}
                            disabled={!editable || isSubmitting}
                          />
                        ) : (
                          <Input
                            {...field}
                            value={field.value ?? ""}
                            id={`st-${name}`}
                            disabled={!editable || isSubmitting}
                          />
                        )}
                        {hint && <FieldDescription>{hint}</FieldDescription>}
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                ))}
                <div className="flex items-center justify-end gap-3">
                  {isDirty && !isSubmitting && (
                    <span className="text-xs text-muted-foreground">
                      Unsaved changes
                    </span>
                  )}
                  <Button
                    type="submit"
                    disabled={
                      !editable || isSubmitting || uploading || !isDirty
                    }
                  >
                    {isSubmitting && (
                      <Loader2 className="size-4 animate-spin" />
                    )}{" "}
                    Save changes
                  </Button>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>

        <AppearanceCard appearance={appearance} editable={editable} />
        <PaymentsCard payments={payments} editable={editable} />
        <InstallmentsCard installments={installments} editable={editable} />
      </div>

      <Card className="h-fit lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Plan <Badge>{plan.name}</Badge>
          </CardTitle>
          <CardDescription
            className={plan.expired ? "font-semibold text-destructive" : ""}
          >
            {plan.trial
              ? `Free trial: ${plan.daysLeft} day${plan.daysLeft === 1 ? "" : "s"} left.`
              : plan.expired
                ? "Your trial or plan has expired. Contact the platform owner to renew."
                : "Active plan."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Meter
            label="Staff accounts"
            used={usage.staff}
            max={plan.limits.staff}
          />
          <Meter
            label="Orders this month"
            used={usage.ordersThisMonth}
            max={plan.limits.ordersPerMonth}
          />
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant={plan.features.ai ? "mint" : "secondary"}>
              AI assistant {plan.features.ai ? "on" : "off"}
            </Badge>
            <Badge variant={plan.features.reports ? "mint" : "secondary"}>
              Reports {plan.features.reports ? "on" : "off"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const PAY_FIELDS = {
  bank: [
    ["title", "Bank name"],
    ["name", "Account title"],
    ["account", "Account number / IBAN"],
  ],
  easypaisa: [
    ["name", "Account name"],
    ["account", "Mobile number"],
  ],
  jazzcash: [
    ["name", "Account name"],
    ["account", "Mobile number"],
  ],
};

function PaymentsCard({ payments, editable }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm({ defaultValues: payments });
  const onSubmit = (values) =>
    submitSettings(savePaymentsAction, values, "Payment methods saved.", {
      router,
      reset,
    });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment methods</CardTitle>
        <CardDescription>
          Choose how customers can pay at checkout. Online payments are
          confirmed by you: the customer sends money and enters the transaction
          ID, then you mark the order paid.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {Object.keys(PAYMENT_METHODS).map((id) => {
              const enabled = !!watch(`${id}.enabled`);
              const missingAccount =
                id !== "cod" &&
                enabled &&
                !String(watch(`${id}.account`) ?? "").trim();
              return (
                <div key={id} className="space-y-3 rounded-xl border p-4">
                  <Controller
                    name={`${id}.enabled`}
                    control={control}
                    render={({ field }) => (
                      <Field orientation="horizontal">
                        <Switch
                          id={`pm-${id}`}
                          checked={!!field.value}
                          onCheckedChange={field.onChange}
                          disabled={!editable || isSubmitting}
                        />
                        <FieldLabel
                          htmlFor={`pm-${id}`}
                          className="font-semibold"
                        >
                          {PAYMENT_METHODS[id].label}
                        </FieldLabel>
                      </Field>
                    )}
                  />
                  {id !== "cod" && enabled && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(PAY_FIELDS[id] ?? []).map(([key, label]) => (
                        <Controller
                          key={key}
                          name={`${id}.${key}`}
                          control={control}
                          render={({ field }) => (
                            <Field>
                              <FieldLabel htmlFor={`pm-${id}-${key}`}>
                                {label}
                              </FieldLabel>
                              <Input
                                {...field}
                                value={field.value ?? ""}
                                id={`pm-${id}-${key}`}
                                disabled={!editable || isSubmitting}
                              />
                            </Field>
                          )}
                        />
                      ))}
                      <Controller
                        name={`${id}.instructions`}
                        control={control}
                        render={({ field }) => (
                          <Field className="sm:col-span-2">
                            <FieldLabel htmlFor={`pm-${id}-ins`}>
                              Instructions (optional)
                            </FieldLabel>
                            <Input
                              {...field}
                              value={field.value ?? ""}
                              id={`pm-${id}-ins`}
                              placeholder="e.g. Send a screenshot on WhatsApp"
                              disabled={!editable || isSubmitting}
                            />
                          </Field>
                        )}
                      />
                      {missingAccount && (
                        <p className="text-xs font-semibold text-destructive sm:col-span-2">
                          Add your account details. Customers will not know
                          where to send money without them.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <div className="flex items-center justify-end gap-3">
              {isDirty && !isSubmitting && (
                <span className="text-xs text-muted-foreground">
                  Unsaved changes
                </span>
              )}
              <Button
                type="submit"
                disabled={!editable || isSubmitting || !isDirty}
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}{" "}
                Save payment methods
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

function AppearanceCard({ appearance, editable }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm({ defaultValues: appearance });
  const on = watch("announcement.enabled");
  const onSubmit = (values) =>
    submitSettings(saveAppearanceAction, values, "Storefront look saved.", {
      router,
      reset,
    });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Storefront look</CardTitle>
        <CardDescription>
          Brand color and the announcement bar at the top of your shop.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              name="theme"
              control={control}
              render={({ field }) => (
                <Field>
                  <FieldLabel>Brand color</FieldLabel>
                  <div
                    role="radiogroup"
                    aria-label="Brand color"
                    className="flex flex-wrap gap-3"
                  >
                    {THEME_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={field.value === id}
                        aria-label={THEMES[id].label}
                        disabled={!editable || isSubmitting}
                        onClick={() => field.onChange(id)}
                        className={
                          "grid size-10 place-items-center rounded-full border-2 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none " +
                          (field.value === id
                            ? "border-foreground ring-2 ring-foreground/20 ring-offset-2 ring-offset-background"
                            : "border-transparent")
                        }
                        style={{ backgroundColor: THEMES[id].swatch }}
                      >
                        {field.value === id && (
                          <span className="size-2 rounded-full bg-white" />
                        )}
                      </button>
                    ))}
                  </div>
                  <FieldDescription>
                    {THEMES[field.value]?.label}. Buttons, links and highlights
                    use this color.
                  </FieldDescription>
                </Field>
              )}
            />
            <Controller
              name="announcement.enabled"
              control={control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch
                    id="an-on"
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                    disabled={!editable || isSubmitting}
                  />
                  <FieldLabel htmlFor="an-on" className="font-semibold">
                    Show announcement bar
                  </FieldLabel>
                </Field>
              )}
            />
            {on && (
              <>
                {[
                  [
                    "text",
                    "Announcement text",
                    "Free delivery on orders above Rs. 25,000",
                  ],
                  ["ctaLabel", "Button label (optional)", "Shop deals"],
                  ["ctaHref", "Button link (optional)", "/deals"],
                ].map(([key, label, ph]) => (
                  <Controller
                    key={key}
                    name={`announcement.${key}`}
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={`an-${key}`}>{label}</FieldLabel>
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          id={`an-${key}`}
                          placeholder={ph}
                          disabled={!editable || isSubmitting}
                        />
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                ))}
              </>
            )}
            <div className="flex items-center justify-end gap-3">
              {isDirty && !isSubmitting && (
                <span className="text-xs text-muted-foreground">
                  Unsaved changes
                </span>
              )}
              <Button
                type="submit"
                disabled={!editable || isSubmitting || !isDirty}
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}{" "}
                Save look
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

// Live misaal: Rs. 100,000 ke phone par har plan ki mahana qist kitni banegi.
function InstallmentPreview({ control }) {
  const plans = useWatch({ control, name: "plans" }) ?? [];
  const rows = plans
    .map((p) => {
      const months = Number(p?.months);
      if (!(months > 0)) return null;
      const pct = Number(p?.markupPct) || 0;
      return {
        months,
        pct,
        monthly: Math.round((100000 * (1 + pct / 100)) / months),
      };
    })
    .filter(Boolean);
  if (rows.length === 0) return null;
  return (
    <div
      className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground"
      aria-live="polite"
    >
      <p className="mb-1 font-semibold text-foreground">
        Example: a {formatPrice(100000)} phone
      </p>
      <ul className="space-y-0.5">
        {rows.map((r) => (
          <li key={r.months}>
            {r.months} months at {r.pct}% markup:{" "}
            <span className="font-semibold text-foreground">
              {formatPrice(r.monthly)} / month
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InstallmentsCard({ installments, editable }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm({
    defaultValues: {
      ...installments,
      plans: Array.from(
        { length: 4 },
        (_, i) => installments.plans[i] ?? { months: "", markupPct: "" },
      ),
    },
  });
  const on = watch("enabled");
  const onSubmit = (values) =>
    submitSettings(
      saveInstallmentsAction,
      {
        ...values,
        plans: values.plans
          .filter((p) => String(p.months ?? "").trim() !== "")
          .map((p) => ({
            ...p,
            markupPct:
              String(p.markupPct ?? "").trim() === "" ? 0 : p.markupPct,
          })),
      },
      "Installment plans saved.",
      { router, reset: () => reset(values) },
    );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Installment calculator</CardTitle>
        <CardDescription>
          Shows "from Rs. X / month" on product pages. It is only a calculator:
          customers contact you to apply, you approve and collect the
          installments yourself.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              name="enabled"
              control={control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch
                    id="in-on"
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                    disabled={!editable || isSubmitting}
                  />
                  <FieldLabel htmlFor="in-on" className="font-semibold">
                    Show installment plans
                  </FieldLabel>
                </Field>
              )}
            />
            {on && (
              <>
                <Controller
                  name="minPrice"
                  control={control}
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="in-min">
                        Only for products priced at or above (Rs.)
                      </FieldLabel>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        id="in-min"
                        inputMode="numeric"
                        disabled={!editable || isSubmitting}
                      />
                    </Field>
                  )}
                />
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="grid grid-cols-2 gap-3">
                    <Controller
                      name={`plans.${i}.months`}
                      control={control}
                      render={({ field }) => (
                        <Field>
                          <FieldLabel htmlFor={`in-m-${i}`}>
                            Plan {i + 1}: months
                          </FieldLabel>
                          <Input
                            {...field}
                            value={field.value ?? ""}
                            id={`in-m-${i}`}
                            inputMode="numeric"
                            placeholder="e.g. 6"
                            disabled={!editable || isSubmitting}
                          />
                        </Field>
                      )}
                    />
                    <Controller
                      name={`plans.${i}.markupPct`}
                      control={control}
                      render={({ field }) => (
                        <Field>
                          <FieldLabel htmlFor={`in-p-${i}`}>
                            Markup %
                          </FieldLabel>
                          <Input
                            {...field}
                            value={field.value ?? ""}
                            id={`in-p-${i}`}
                            inputMode="decimal"
                            placeholder="e.g. 10"
                            disabled={!editable || isSubmitting}
                          />
                        </Field>
                      )}
                    />
                  </div>
                ))}
                <InstallmentPreview control={control} />
                <FieldDescription>
                  Leave a plan's months empty to skip it. Total = price +
                  markup, monthly = total / months.
                </FieldDescription>
              </>
            )}
            <div className="flex items-center justify-end gap-3">
              {isDirty && !isSubmitting && (
                <span className="text-xs text-muted-foreground">
                  Unsaved changes
                </span>
              )}
              <Button
                type="submit"
                disabled={!editable || isSubmitting || !isDirty}
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}{" "}
                Save installments
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
