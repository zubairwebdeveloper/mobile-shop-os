"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthCard, NotConfiguredNotice } from "@/components/auth/auth-card";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { loginWithEmail } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { loginSchema } from "@/lib/validations/auth";
import { safeRedirect } from "@/lib/utils/redirect";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeRedirect(params.get("next"));
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  async function onSubmit(values) {
    try {
      await loginWithEmail(values);
      router.replace(next);
    } catch (e) {
      toast.error(authErrorMessage(e));
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to track orders and sync your cart across devices."
      footer={
        <span>
          New here?{" "}
          <Link href={`/register${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-primary hover:underline">
            Create an account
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
                name="email"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="login-email">Email</FieldLabel>
                    <Input {...field} id="login-email" type="email" autoComplete="email" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="password"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <div className="flex items-center justify-between">
                      <FieldLabel htmlFor="login-password">Password</FieldLabel>
                      <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                        Forgot password?
                      </Link>
                    </div>
                    <PasswordInput {...field} id="login-password" autoComplete="current-password" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Sign in
              </Button>
            </FieldGroup>
          </form>
        </>
      )}
    </AuthCard>
  );
}
