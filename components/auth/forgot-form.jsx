"use client";

import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { useState } from "react";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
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
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });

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

  return (
    <AuthCard
      title="Reset your password"
      description="Enter your email and we'll send you a reset link."
      footer={
        <Link href={withBase(base, "/login")} className="font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      {!isFirebaseConfigured ? (
        <NotConfiguredNotice />
      ) : sent ? (
        <p role="status" className="rounded-lg bg-muted p-4 text-sm">
          If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              name="email"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
                  <Input {...field} id="forgot-email" type="email" autoComplete="email" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              Send reset link
            </Button>
          </FieldGroup>
        </form>
      )}
    </AuthCard>
  );
}
