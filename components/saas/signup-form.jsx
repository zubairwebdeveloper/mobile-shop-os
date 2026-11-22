"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { signupAction } from "@/app/saas/actions";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signupSchema } from "@/lib/validations/tenant";

const slugify = (v) => v.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

export function SignupForm({ rootDomain }) {
  const [done, setDone] = useState(null);
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting, dirtyFields },
  } = useForm({ resolver: zodResolver(signupSchema), defaultValues: { shopName: "", slug: "", ownerName: "", ownerEmail: "", password: "" } });

  async function onSubmit(values) {
    const res = await signupAction(values);
    if (!res.ok) return toast.error(res.error);
    const port = window.location.port ? `:${window.location.port}` : "";
    setDone(`${window.location.protocol}//${res.host}${port}/admin/login`);
  }

  if (done) {
    return (
      <div className="grid min-h-[70dvh] place-items-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl">Your shop is ready</CardTitle>
            <CardDescription>Sign in with the email and password you just chose.</CardDescription>
          </CardHeader>
          <CardContent className="mt-4">
            <a className="text-primary break-all underline" href={done}>{done}</a>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid min-h-[70dvh] place-items-center p-4">
      <Card className="w-full max-w-md">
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
                        if (!dirtyFields.slug) setValue("slug", slugify(e.target.value));
                      }}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="slug"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="su-slug">Shop address</FieldLabel>
                    <Input {...field} id="su-slug" aria-invalid={fieldState.invalid} disabled={isSubmitting} autoCapitalize="none" />
                    <FieldDescription>{field.value || "your-shop"}.{rootDomain}</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="ownerName"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="su-name">Your name</FieldLabel>
                    <Input {...field} id="su-name" autoComplete="name" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="ownerEmail"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="su-email">Email</FieldLabel>
                    <Input {...field} id="su-email" type="email" autoComplete="email" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="password"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="su-pass">Password</FieldLabel>
                    <PasswordInput {...field} id="su-pass" autoComplete="new-password" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" />} Create shop
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
