"use client";

import { useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Check,
  Copy,
  Loader2,
  PartyPopper,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { signupAction } from "@/app/saas/actions";
import { PasswordInput } from "@/components/auth/password-input";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { signupSchema } from "@/lib/validations/tenant";
import { cn } from "@/lib/utils";

const slugify = (v) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);

function strength(pw) {
  if (!pw) return { score: 0, label: "" };
  let s = 0;
  if (pw.length >= 12) s++;
  if (pw.length >= 16) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return {
    score: s,
    label: ["Too short", "Weak", "Okay", "Good", "Strong"][s],
  };
}

export function SignupForm({ rootDomain }) {
  const [done, setDone] = useState(null);
  const [copied, setCopied] = useState(false);
  const slugTouched = useRef(false);
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      shopName: "",
      slug: "",
      ownerName: "",
      ownerEmail: "",
      password: "",
    },
  });
  const [shopName, slug, password] = watch(["shopName", "slug", "password"]);
  const pw = useMemo(() => strength(password), [password]);

  async function onSubmit(values) {
    const res = await signupAction(values);
    if (!res.ok) return toast.error(res.error);
    setDone({
      admin: `${window.location.origin}/shop/${res.tenantId}/admin/login`,
      store: `${window.location.origin}/shop/${res.tenantId}`,
    });
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy. Select the link and copy it manually.");
    }
  }

  if (done) {
    return (
      <div className="grid min-h-[70dvh] place-items-center p-4">
        <Tilt3D className="w-full max-w-md rounded-xl" max={3}>
          <Card className="w-full max-w-md">
            <CardHeader>
              <span className="mb-2 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <PartyPopper className="size-5" />
              </span>
              <CardTitle className="text-2xl">Your shop is ready</CardTitle>
              <CardDescription>
                Sign in with the email and password you just chose.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Your store link
                  </p>
                  <p className="truncate text-sm font-semibold">{done.store}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => copy(done.store)}
                  aria-label="Copy store link"
                >
                  {copied ? <Check className="text-primary" /> : <Copy />}
                </Button>
              </div>
              <a
                href={done.admin}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group/go relative w-full overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]",
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/go:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  Open your admin{" "}
                  <ArrowRight className="transition-transform duration-300 group-hover/go:translate-x-1.5" />
                </span>
              </a>
              <p className="break-all text-xs text-muted-foreground">
                {done.admin}
              </p>
            </CardContent>
          </Card>
        </Tilt3D>
      </div>
    );
  }

  return (
    <div className="grid min-h-[70dvh] place-items-center p-4">
      <div className="w-full max-w-md space-y-4">
        {/* Live preview: jo likhte ho wahi store link banta dikhta hai */}
        <div
          className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-soft"
          aria-live="polite"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Store className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">
              {shopName || "Your shop name"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              /shop/{slug || "your-shop"}
            </p>
          </div>
        </div>

        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-2xl">Create your shop</CardTitle>
            <CardDescription>14-day trial. No card needed.</CardDescription>
          </CardHeader>
          <CardContent className="mt-5">
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup>
                <Controller
                  name="shopName"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="su-shop">Shop name</FieldLabel>
                      <Input
                        {...field}
                        id="su-shop"
                        aria-invalid={fieldState.invalid}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          field.onChange(e);
                          if (!slugTouched.current)
                            setValue("slug", slugify(e.target.value));
                        }}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  name="slug"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="su-slug">Shop address</FieldLabel>
                      <Input
                        {...field}
                        id="su-slug"
                        aria-invalid={fieldState.invalid}
                        disabled={isSubmitting}
                        autoCapitalize="none"
                        onChange={(e) => {
                          slugTouched.current = true;
                          field.onChange(slugify(e.target.value));
                        }}
                      />
                      <FieldDescription>
                        Store link: /shop/{field.value || "your-shop"}
                      </FieldDescription>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  name="ownerName"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="su-name">Your name</FieldLabel>
                      <Input
                        {...field}
                        id="su-name"
                        autoComplete="name"
                        aria-invalid={fieldState.invalid}
                        disabled={isSubmitting}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  name="ownerEmail"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="su-email">Email</FieldLabel>
                      <Input
                        {...field}
                        id="su-email"
                        type="email"
                        autoComplete="email"
                        aria-invalid={fieldState.invalid}
                        disabled={isSubmitting}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  name="password"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="su-pass">Password</FieldLabel>
                      <PasswordInput
                        {...field}
                        id="su-pass"
                        autoComplete="new-password"
                        aria-invalid={fieldState.invalid}
                        disabled={isSubmitting}
                      />
                      <div
                        className="flex items-center gap-2"
                        aria-live="polite"
                      >
                        <div
                          className="flex h-1.5 flex-1 gap-1"
                          aria-hidden="true"
                        >
                          {[1, 2, 3, 4].map((n) => (
                            <span
                              key={n}
                              className={cn(
                                "h-full flex-1 rounded-full bg-muted transition-colors duration-300",
                                pw.score >= n &&
                                  (pw.score >= 3
                                    ? "bg-primary"
                                    : "bg-amber-500"),
                              )}
                            />
                          ))}
                        </div>
                        <span className="w-16 text-right text-xs text-muted-foreground">
                          {pw.label}
                        </span>
                      </div>
                      <FieldDescription>
                        At least 12 characters.
                      </FieldDescription>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="group/sub relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/sub:scale-x-100"
                  />
                  <span className="relative flex items-center gap-2">
                    {isSubmitting && <Loader2 className="animate-spin" />}
                    {isSubmitting ? "Creating your shop" : "Create shop"}
                    {!isSubmitting && (
                      <ArrowRight className="transition-transform duration-300 group-hover/sub:translate-x-1.5" />
                    )}
                  </span>
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
