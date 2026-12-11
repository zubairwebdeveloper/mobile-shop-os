"use client";

import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { useState } from "react";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail, MailCheck } from "lucide-react";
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
import { sendResetEmail } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { forgotSchema } from "@/lib/validations/auth";

export function ForgotForm() {
  const base = useBase();
  const [sent, setSent] = useState(false);
  const {
    control,
    handleSubmit,
    getValues,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit({ email }) {
    try {
      await sendResetEmail(email);
      setSent(true);
    } catch (e) {
      // user-not-found ko bhi "sent" dikhate hain taake koi email enumerate na kar sake.
      if (e?.code === "auth/user-not-found") setSent(true);
      else toast.error(authErrorMessage(e));
    }
  }

  function tryAnotherEmail() {
    reset({ email: "" });
    setSent(false);
  }

  return (
    <AuthCard
      title="Reset your password"
      description="Enter your email and we'll send you a reset link."
      footer={
        <Link
          href={withBase(base, "/login")}
          className="rounded font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Back to sign in
        </Link>
      }
    >
      {!isFirebaseConfigured ? (
        <NotConfiguredNotice />
      ) : sent ? (
        <div role="status" aria-live="polite" className="space-y-5 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <MailCheck className="size-7" aria-hidden />
          </span>
          <div className="space-y-1.5">
            <p className="text-base font-semibold">Check your inbox</p>
            <p className="text-sm text-muted-foreground">
              If an account exists for{" "}
              <span className="break-all font-medium text-foreground">
                {getValues("email")}
              </span>
              , a reset link is on its way. Check your spam folder too.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full rounded-xl"
            onClick={tryAnotherEmail}
          >
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              name="email"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      {...field}
                      id="forgot-email"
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
            <Button
              type="submit"
              className="min-h-11 w-full rounded-xl transition-transform active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              )}
              {isSubmitting ? "Sending..." : "Send reset link"}
            </Button>
          </FieldGroup>
        </form>
      )}
    </AuthCard>
  );
}
