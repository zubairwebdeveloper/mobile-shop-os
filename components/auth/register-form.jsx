"use client";

import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthCard, NotConfiguredNotice } from "@/components/auth/auth-card";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { registerWithEmail } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { registerSchema } from "@/lib/validations/auth";
import { safeRedirect } from "@/lib/utils/redirect";

export function RegisterForm() {
  const base = useBase();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeRedirect(params.get("next"));
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "", acceptTerms: false },
  });

  async function onSubmit({ name, email, password }) {
    try {
      await registerWithEmail({ name, email, password });
      toast.success("Account created. Check your inbox to verify your email.");
      router.replace(`/verify-email?next=${encodeURIComponent(next)}`);
    } catch (e) {
      toast.error(authErrorMessage(e));
    }
  }

  return (
    <AuthCard
      title="Create your account"
      description="Save your cart, track orders and checkout faster."
      footer={
        <span>
          Already registered?{" "}
          <Link href={withBase(base, "/login")} className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      {!isFirebaseConfigured ? (
        <NotConfiguredNotice />
      ) : (
        <>
          <GoogleButton disabled={isSubmitting} onSuccess={() => router.replace(next)} />
          <OrDivider />
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <Controller
                name="name"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="reg-name">Full name</FieldLabel>
                    <Input {...field} id="reg-name" autoComplete="name" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="email"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="reg-email">Email</FieldLabel>
                    <Input {...field} id="reg-email" type="email" autoComplete="email" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="password"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="reg-password">Password</FieldLabel>
                    <PasswordInput {...field} id="reg-password" autoComplete="new-password" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    <FieldDescription>At least 8 characters with a letter and a number.</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="confirmPassword"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="reg-confirm">Confirm password</FieldLabel>
                    <PasswordInput {...field} id="reg-confirm" autoComplete="new-password" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="acceptTerms"
                control={control}
                render={({ field, fieldState }) => (
                  <Field orientation="horizontal" data-invalid={fieldState.invalid}>
                    <Checkbox
                      id="reg-terms"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    <FieldLabel htmlFor="reg-terms" className="font-normal">
                      I agree to the terms and privacy policy
                    </FieldLabel>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Create account
              </Button>
            </FieldGroup>
          </form>
        </>
      )}
    </AuthCard>
  );
}
