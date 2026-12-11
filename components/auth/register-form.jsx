"use client";

import { useRef, useState } from "react";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Check, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
  AnimatePresence,
} from "framer-motion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { AuthCard, NotConfiguredNotice } from "@/components/auth/auth-card";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { registerWithEmail } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { registerSchema } from "@/lib/validations/auth";
import { safeRedirect } from "@/lib/utils/redirect";

// --- Password strength heuristic (no new dependency) ---------------------
function getPasswordStrength(password) {
  if (!password) return { score: 0, label: "" };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const capped = Math.min(score, 4);
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  return { score: capped, label: labels[capped] };
}

const STRENGTH_COLORS = [
  "bg-destructive",
  "bg-destructive",
  "bg-amber-500",
  "bg-lime-500",
  "bg-emerald-500",
];

// --- 3D tilt wrapper -------------------------------------------------------
function TiltCard({ children }) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [4, -4]), {
    stiffness: 220,
    damping: 20,
  });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-4, 4]), {
    stiffness: 220,
    damping: 20,
  });
  const glowX = useTransform(x, [-0.5, 0.5], ["0%", "100%"]);
  const glowY = useTransform(y, [-0.5, 0.5], ["0%", "100%"]);

  function handleMouseMove(e) {
    if (prefersReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        prefersReducedMotion
          ? undefined
          : { rotateX, rotateY, transformPerspective: 1000 }
      }
      className="relative [transform-style:preserve-3d] overflow-hidden"
    >
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: useTransform(
              [glowX, glowY],
              ([gx, gy]) =>
                `radial-gradient(420px circle at ${gx} ${gy}, color-mix(in srgb, var(--primary) 14%, transparent), transparent 60%)`,
            ),
          }}
        />
      )}
      {children}
    </motion.div>
  );
}

export function RegisterForm() {
  const base = useBase();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeRedirect(params.get("next"));
  const [passwordValue, setPasswordValue] = useState("");
  const strength = getPasswordStrength(passwordValue);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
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
    <div className="group">
      <TiltCard>
        <AuthCard
          title="Create your account"
          description="Save your cart, track orders and checkout faster."
          footer={
            <span>
              Already registered?{" "}
              <Link
                href={withBase(base, "/login")}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </span>
          }
        >
          {!isFirebaseConfigured ? (
            <NotConfiguredNotice />
          ) : (
            <>
              <motion.div
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <GoogleButton
                  disabled={isSubmitting}
                  onSuccess={() => router.replace(next)}
                />
              </motion.div>
              <OrDivider />
              <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <FieldGroup>
                  <Controller
                    name="name"
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="reg-name">Full name</FieldLabel>
                        <motion.div whileFocus={{ scale: 1.004 }}>
                          <Input
                            {...field}
                            id="reg-name"
                            autoComplete="name"
                            aria-invalid={fieldState.invalid}
                            disabled={isSubmitting}
                            className="transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)]"
                          />
                        </motion.div>
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    name="email"
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="reg-email">Email</FieldLabel>
                        <Input
                          {...field}
                          id="reg-email"
                          type="email"
                          autoComplete="email"
                          aria-invalid={fieldState.invalid}
                          disabled={isSubmitting}
                          className="transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)]"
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
                        <FieldLabel htmlFor="reg-password">Password</FieldLabel>
                        <PasswordInput
                          {...field}
                          id="reg-password"
                          autoComplete="new-password"
                          aria-invalid={fieldState.invalid}
                          disabled={isSubmitting}
                          onChange={(e) => {
                            field.onChange(e);
                            setPasswordValue(e.target.value);
                          }}
                          className="transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)]"
                        />
                        <div className="mt-1.5 flex gap-1" aria-hidden="true">
                          {[0, 1, 2, 3].map((i) => (
                            <motion.span
                              key={i}
                              className={`h-1 flex-1 rounded-full ${i < strength.score ? STRENGTH_COLORS[strength.score] : "bg-muted"}`}
                              initial={false}
                              animate={{
                                opacity: i < strength.score ? 1 : 0.5,
                              }}
                              transition={{ duration: 0.2 }}
                            />
                          ))}
                        </div>
                        <FieldDescription className="flex items-center gap-1">
                          {strength.label && (
                            <span className="inline-flex items-center gap-1">
                              <ShieldCheck className="size-3.5" />
                              {strength.label} —
                            </span>
                          )}
                          At least 8 characters with a letter and a number.
                        </FieldDescription>
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    name="confirmPassword"
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="reg-confirm">
                          Confirm password
                        </FieldLabel>
                        <PasswordInput
                          {...field}
                          id="reg-confirm"
                          autoComplete="new-password"
                          aria-invalid={fieldState.invalid}
                          disabled={isSubmitting}
                          className="transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_16%,transparent)]"
                        />
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    name="acceptTerms"
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field
                        orientation="horizontal"
                        data-invalid={fieldState.invalid}
                      >
                        <motion.div
                          whileTap={{ scale: 0.9 }}
                          className="inline-flex"
                        >
                          <Checkbox
                            id="reg-terms"
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            aria-invalid={fieldState.invalid}
                            disabled={isSubmitting}
                          />
                        </motion.div>
                        <FieldLabel htmlFor="reg-terms" className="font-normal">
                          I agree to the terms and privacy policy
                        </FieldLabel>
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                  <motion.div
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: "spring", stiffness: 400, damping: 22 }}
                  >
                    <Button
                      type="submit"
                      className="w-full overflow-hidden"
                      disabled={isSubmitting}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {isSubmitting ? (
                          <motion.span
                            key="loading"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="inline-flex items-center gap-2"
                          >
                            <Loader2 className="size-4 animate-spin" />
                            Creating account
                          </motion.span>
                        ) : (
                          <motion.span
                            key="idle"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="inline-flex items-center gap-2"
                          >
                            <Check className="size-4" />
                            Create account
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </Button>
                  </motion.div>
                </FieldGroup>
              </form>
            </>
          )}
        </AuthCard>
      </TiltCard>
    </div>
  );
}
