"use client";

import { apiUrl } from "@/services/firebase/tenant-path";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { PAYMENT_METHODS } from "@/lib/payments/methods";
import { THEMES, THEME_IDS } from "@/lib/theme/presets";
import { saveInstallmentsAction, saveAppearanceAction, savePaymentsAction, saveBrandingAction } from "@/app/admin/settings-actions";

const FIELDS = [
  ["name", "Shop name", "text"],
  ["shortName", "Short name (header logo, optional)", "text"],
  ["tagline", "Tagline", "text"],
  ["description", "Short description", "textarea"],
  ["phone", "Phone", "text"],
  ["email", "Contact email", "text"],
  ["whatsapp", "WhatsApp number", "text", "With country code, e.g. 923001234567"],
  ["address", "Address", "text"],
];

function Meter({ label, used, max }) {
  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm"><span>{label}</span><span className="font-medium tabular-nums">{used} / {max}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemin={0} aria-valuemax={max}>
        <div className={pct >= 90 ? "h-full bg-destructive" : "h-full bg-primary"} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function SettingsClient({ site, plan, usage, payments, installments, appearance, editable }) {
  const router = useRouter();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const { control, handleSubmit, setValue, watch, formState: { isSubmitting } } = useForm({ defaultValues: { ...site, logo: site.logo ?? "" } });
  const logo = watch("logo");

  async function upload(file) {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(apiUrl("/api/admin/upload"), { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!json.ok) return toast.error(json.error ?? "Upload failed.");
      setValue("logo", json.url, { shouldDirty: true });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function onSubmit(values) {
    const res = await saveBrandingAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Settings saved. Storefront updates within a few seconds.");
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Shop branding</CardTitle>
          <CardDescription>Name, logo and contact details shown on your storefront.</CardDescription>
        </CardHeader>
        <CardContent>
          {!editable && <p role="note" className="mb-4 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Firebase Admin is not configured, so settings are read-only.</p>}
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <Controller
                name="logo"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="st-logo">Logo</FieldLabel>
                    <div className="flex items-center gap-3">
                      {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logo} alt="Logo preview" className="size-14 rounded-xl border bg-white object-contain" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="grid size-14 place-items-center rounded-xl border border-dashed text-xs text-muted-foreground">None</div>
                      )}
                      <Input {...field} id="st-logo" placeholder="https://… (or upload)" disabled={!editable || isSubmitting} />
                      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Upload logo" onChange={(e) => upload(e.target.files?.[0])} />
                      <Button type="button" variant="outline" disabled={!editable || uploading} onClick={() => fileRef.current?.click()}>
                        {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload
                      </Button>
                    </div>
                    <FieldDescription>PNG, JPG or WebP, under 2 MB. Square works best.</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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
                      {type === "textarea" ? <Textarea {...field} id={`st-${name}`} rows={3} disabled={!editable || isSubmitting} /> : <Input {...field} id={`st-${name}`} disabled={!editable || isSubmitting} />}
                      {hint && <FieldDescription>{hint}</FieldDescription>}
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              ))}
              <div className="flex justify-end">
                <Button type="submit" disabled={!editable || isSubmitting || uploading}>
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />} Save changes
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

      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">Plan <Badge>{plan.name}</Badge></CardTitle>
          <CardDescription>
            {plan.trial ? `Free trial: ${plan.daysLeft} day${plan.daysLeft === 1 ? "" : "s"} left.` : plan.expired ? "Your trial or plan has expired. Contact the platform owner to renew." : "Active plan."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Meter label="Staff accounts" used={usage.staff} max={plan.limits.staff} />
          <Meter label="Orders this month" used={usage.ordersThisMonth} max={plan.limits.ordersPerMonth} />
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant={plan.features.ai ? "mint" : "secondary"}>AI assistant {plan.features.ai ? "on" : "off"}</Badge>
            <Badge variant={plan.features.reports ? "mint" : "secondary"}>Reports {plan.features.reports ? "on" : "off"}</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const PAY_FIELDS = {
  bank: [["title", "Bank name"], ["name", "Account title"], ["account", "Account number / IBAN"]],
  easypaisa: [["name", "Account name"], ["account", "Mobile number"]],
  jazzcash: [["name", "Account name"], ["account", "Mobile number"]],
};

function PaymentsCard({ payments, editable }) {
  const router = useRouter();
  const { control, handleSubmit, watch, formState: { isSubmitting } } = useForm({ defaultValues: payments });
  async function onSubmit(values) {
    const res = await savePaymentsAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Payment methods saved.");
    router.refresh();
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment methods</CardTitle>
        <CardDescription>Choose how customers can pay at checkout. Online payments are confirmed by you: the customer sends money and enters the transaction ID, then you mark the order paid.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {Object.keys(PAYMENT_METHODS).map((id) => (
              <div key={id} className="space-y-3 rounded-xl border p-4">
                <Controller
                  name={`${id}.enabled`}
                  control={control}
                  render={({ field }) => (
                    <Field orientation="horizontal">
                      <Switch id={`pm-${id}`} checked={!!field.value} onCheckedChange={field.onChange} disabled={!editable || isSubmitting} />
                      <FieldLabel htmlFor={`pm-${id}`} className="font-semibold">{PAYMENT_METHODS[id].label}</FieldLabel>
                    </Field>
                  )}
                />
                {id !== "cod" && watch(`${id}.enabled`) && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {PAY_FIELDS[id].map(([key, label]) => (
                      <Controller
                        key={key}
                        name={`${id}.${key}`}
                        control={control}
                        render={({ field }) => (
                          <Field>
                            <FieldLabel htmlFor={`pm-${id}-${key}`}>{label}</FieldLabel>
                            <Input {...field} id={`pm-${id}-${key}`} disabled={!editable || isSubmitting} />
                          </Field>
                        )}
                      />
                    ))}
                    <Controller
                      name={`${id}.instructions`}
                      control={control}
                      render={({ field }) => (
                        <Field className="sm:col-span-2">
                          <FieldLabel htmlFor={`pm-${id}-ins`}>Instructions (optional)</FieldLabel>
                          <Input {...field} id={`pm-${id}-ins`} placeholder="e.g. Send a screenshot on WhatsApp" disabled={!editable || isSubmitting} />
                        </Field>
                      )}
                    />
                  </div>
                )}
              </div>
            ))}
            <div className="flex justify-end">
              <Button type="submit" disabled={!editable || isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />} Save payment methods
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
  const { control, handleSubmit, watch, formState: { isSubmitting } } = useForm({ defaultValues: appearance });
  const on = watch("announcement.enabled");
  async function onSubmit(values) {
    const res = await saveAppearanceAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Storefront look saved.");
    router.refresh();
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Storefront look</CardTitle>
        <CardDescription>Brand color and the announcement bar at the top of your shop.</CardDescription>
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
                  <div role="radiogroup" aria-label="Brand color" className="flex flex-wrap gap-3">
                    {THEME_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={field.value === id}
                        aria-label={THEMES[id].label}
                        disabled={!editable || isSubmitting}
                        onClick={() => field.onChange(id)}
                        className={"grid size-10 place-items-center rounded-full border-2 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none " + (field.value === id ? "border-foreground" : "border-transparent")}
                        style={{ backgroundColor: THEMES[id].swatch }}
                      >
                        {field.value === id && <span className="size-2 rounded-full bg-white" />}
                      </button>
                    ))}
                  </div>
                  <FieldDescription>{THEMES[field.value]?.label}. Buttons, links and highlights use this color.</FieldDescription>
                </Field>
              )}
            />
            <Controller
              name="announcement.enabled"
              control={control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch id="an-on" checked={!!field.value} onCheckedChange={field.onChange} disabled={!editable || isSubmitting} />
                  <FieldLabel htmlFor="an-on" className="font-semibold">Show announcement bar</FieldLabel>
                </Field>
              )}
            />
            {on && (
              <>
                {[["text", "Announcement text", "Free delivery on orders above Rs. 25,000"], ["ctaLabel", "Button label (optional)", "Shop deals"], ["ctaHref", "Button link (optional)", "/deals"]].map(([key, label, ph]) => (
                  <Controller
                    key={key}
                    name={`announcement.${key}`}
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={`an-${key}`}>{label}</FieldLabel>
                        <Input {...field} id={`an-${key}`} placeholder={ph} disabled={!editable || isSubmitting} />
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />
                ))}
              </>
            )}
            <div className="flex justify-end">
              <Button type="submit" disabled={!editable || isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />} Save look
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

function InstallmentsCard({ installments, editable }) {
  const router = useRouter();
  const { control, handleSubmit, watch, formState: { isSubmitting } } = useForm({ defaultValues: { ...installments, plans: Array.from({ length: 4 }, (_, i) => installments.plans[i] ?? { months: "", markupPct: "" }) } });
  const on = watch("enabled");
  async function onSubmit(values) {
    const res = await saveInstallmentsAction({ ...values, plans: values.plans.filter((p) => String(p.months ?? "").trim() !== "").map((p) => ({ ...p, markupPct: String(p.markupPct ?? "").trim() === "" ? 0 : p.markupPct })) });
    if (!res.ok) return toast.error(res.error);
    toast.success("Installment plans saved.");
    router.refresh();
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Installment calculator</CardTitle>
        <CardDescription>Shows "from Rs. X / month" on product pages. It is only a calculator: customers contact you to apply, you approve and collect the installments yourself.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              name="enabled"
              control={control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch id="in-on" checked={!!field.value} onCheckedChange={field.onChange} disabled={!editable || isSubmitting} />
                  <FieldLabel htmlFor="in-on" className="font-semibold">Show installment plans</FieldLabel>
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
                      <FieldLabel htmlFor="in-min">Only for products priced at or above (Rs.)</FieldLabel>
                      <Input {...field} id="in-min" inputMode="numeric" disabled={!editable || isSubmitting} />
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
                          <FieldLabel htmlFor={`in-m-${i}`}>Plan {i + 1}: months</FieldLabel>
                          <Input {...field} id={`in-m-${i}`} inputMode="numeric" placeholder="e.g. 6" disabled={!editable || isSubmitting} />
                        </Field>
                      )}
                    />
                    <Controller
                      name={`plans.${i}.markupPct`}
                      control={control}
                      render={({ field }) => (
                        <Field>
                          <FieldLabel htmlFor={`in-p-${i}`}>Markup %</FieldLabel>
                          <Input {...field} id={`in-p-${i}`} inputMode="decimal" placeholder="e.g. 10" disabled={!editable || isSubmitting} />
                        </Field>
                      )}
                    />
                  </div>
                ))}
                <FieldDescription>Leave a plan's months empty to skip it. Total = price + markup, monthly = total / months.</FieldDescription>
              </>
            )}
            <div className="flex justify-end">
              <Button type="submit" disabled={!editable || isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />} Save installments
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
