"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthCard, NotConfiguredNotice } from "@/components/auth/auth-card";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { loginWithEmail } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { loginSchema } from "@/lib/validations/auth";
import { safeRedirect } from "@/lib/utils/redirect";

const LINK =
  "rounded font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeRedirect(params.get("next"));
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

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
          <Link
            href={`/register${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`}
            className={LINK}
          >
            Create an account
          </Link>
        </span>
      }
    >
      {!isFirebaseConfigured ? (
        <NotConfiguredNotice />
      ) : (
        <>
          <GoogleButton
            disabled={isSubmitting}
            onSuccess={() => router.replace(next)}
          />
          <OrDivider />
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <Controller
                name="email"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="login-email">Email</FieldLabel>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden
                      />
                      <Input
                        {...field}
                        id="login-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        className="min-h-11 rounded-xl pl-9"
                        aria-invalid={fieldState.invalid}
                        disabled={isSubmitting}
                      />
                    </div>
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
                    <div className="flex items-center justify-between gap-3">
                      <FieldLabel htmlFor="login-password">Password</FieldLabel>
                      <Link
                        href="/forgot-password"
                        className={`${LINK} text-xs`}
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <PasswordInput
                      {...field}
                      id="login-password"
                      autoComplete="current-password"
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Button
                type="submit"
                className="min-h-11 w-full rounded-xl transition-transform active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting && (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                )}
                {isSubmitting ? "Signing in..." : "Sign in"}
              </Button>
            </FieldGroup>
          </form>
        </>
      )}
    </AuthCard>
  );
}
