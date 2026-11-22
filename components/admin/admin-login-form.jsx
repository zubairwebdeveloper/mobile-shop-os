"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/password-input";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { exchangeSessionAction } from "@/app/admin/login/actions";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { adminLoginSchema } from "@/lib/validations/admin";

export function AdminLoginForm() {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(adminLoginSchema), defaultValues: { email: "", password: "" } });

  async function onSubmit(values) {
    const auth = getFirebaseAuth();
    try {
      const cred = await signInWithEmailAndPassword(auth, values.email, values.password);
      const res = await exchangeSessionAction({ idToken: await cred.user.getIdToken(true) });
      if (!res.ok) return toast.error(res.error);
      router.replace("/admin");
    } catch {
      toast.error("Sign-in failed. Check your email and password, or ask the owner for access.");
    } finally {
      // Admin ka kaam server cookie se chalta hai; browser mein Firebase session nahi rakhte.
      await signOut(auth).catch(() => {});
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Admin sign in</CardTitle>
          <CardDescription>Staff access for ZUBAIR MOBILE.</CardDescription>
        </CardHeader>
        <CardContent className="mt-5">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup>
                <Controller
                  name="email"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="admin-email">Email</FieldLabel>
                      <Input {...field} id="admin-email" type="email" autoComplete="username" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="password"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="admin-password">Password</FieldLabel>
                      <PasswordInput {...field} id="admin-password" autoComplete="current-password" aria-invalid={fieldState.invalid} disabled={isSubmitting} />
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
        </CardContent>
      </Card>
    </div>
  );
}
