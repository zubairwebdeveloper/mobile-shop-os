"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/password-input";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { exchangeSessionAction } from "@/app/admin/login/actions";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { adminLoginSchema } from "@/lib/validations/admin";
import { useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { Tilt3D } from "@/components/saas/tilt-3d";

export function AdminLoginForm() {
  const router = useRouter();
  const site = useSite();
  const reduce = useReducedMotion();
  const [caps, setCaps] = useState(false);
  const [shake, setShake] = useState(0); // har fail par barhta hai, card hilta hai
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values) {
    const auth = getFirebaseAuth();
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        values.email,
        values.password,
      );
      const res = await exchangeSessionAction({
        idToken: await cred.user.getIdToken(true),
      });
      if (!res.ok) {
        setShake((n) => n + 1);
        return toast.error(res.error);
      }
      router.replace("/admin");
    } catch {
      setShake((n) => n + 1);
      toast.error(
        "Sign-in failed. Check your email and password, or ask the owner for access.",
      );
    } finally {
      // Admin ka kaam server cookie se chalta hai; browser mein Firebase session nahi rakhte.
      await signOut(auth).catch(() => {});
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <motion.div
        key={shake}
        initial={false}
        animate={
          shake && !reduce ? { x: [0, -10, 10, -8, 8, -4, 0] } : { x: 0 }
        }
        transition={{ duration: 0.45 }}
        className="w-full max-w-md"
      >
        <Tilt3D className="rounded-xl" max={3}>
          <Card className="w-full">
            <CardHeader>
              <span className="mb-2 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="size-5" />
              </span>
              <CardTitle className="text-2xl">Admin sign in</CardTitle>
              <CardDescription>
                Staff access for {site.shortName || site.name}.
              </CardDescription>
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
                        <Input
                          {...field}
                          id="admin-email"
                          type="email"
                          autoComplete="username"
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
                        <FieldLabel htmlFor="admin-password">
                          Password
                        </FieldLabel>
                        <PasswordInput
                          {...field}
                          id="admin-password"
                          autoComplete="current-password"
                          aria-invalid={fieldState.invalid}
                          disabled={isSubmitting}
                          onKeyUp={(e) =>
                            setCaps(e.getModifierState?.("CapsLock") ?? false)
                          }
                          onBlur={(e) => {
                            setCaps(false);
                            field.onBlur(e);
                          }}
                        />
                        {caps && (
                          <p
                            role="status"
                            className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400"
                          >
                            <TriangleAlert className="size-3.5" /> Caps Lock is
                            on
                          </p>
                        )}
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Button
                    type="submit"
                    className="group/si relative w-full overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                    disabled={isSubmitting}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/si:scale-x-100"
                    />
                    <span className="relative flex items-center gap-2">
                      {isSubmitting && (
                        <Loader2 className="size-4 animate-spin" />
                      )}
                      {isSubmitting ? "Signing in" : "Sign in"}
                      {!isSubmitting && (
                        <ArrowRight className="size-4 transition-transform duration-300 group-hover/si:translate-x-1.5" />
                      )}
                    </span>
                  </Button>
                  <Link
                    href={withBase(site.base, "/")}
                    className="group/bk inline-flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover/bk:-translate-x-1" />
                    <span className="relative">
                      Back to store
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/bk:scale-x-100"
                      />
                    </span>
                  </Link>
                </FieldGroup>
              </form>
            </CardContent>
          </Card>
        </Tilt3D>
      </motion.div>
    </div>
  );
}
