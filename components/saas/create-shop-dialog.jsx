"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  Copy,
  Dices,
  Loader2,
  Plus,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { createShopAction } from "@/app/saas/actions";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

// Browser ka secure random (Math.random nahi). Letters + digits + symbols, 16 chars.
function generatePassword() {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
  const buf = new Uint32Array(16);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => chars[n % chars.length]).join("");
}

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

// Preview card: mouse ke saath halka 3D tilt.
function LinkPreview({ name, slug }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotateY = useSpring(
    useTransform(mx, [0, 1], reduce ? [0, 0] : [-6, 6]),
    { stiffness: 220, damping: 22 },
  );
  const rotateX = useSpring(
    useTransform(my, [0, 1], reduce ? [0, 0] : [6, -6]),
    { stiffness: 220, damping: 22 },
  );
  return (
    <div style={{ perspective: 700 }}>
      <motion.div
        onPointerMove={(e) => {
          if (reduce || e.pointerType === "touch") return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width);
          my.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          mx.set(0.5);
          my.set(0.5);
        }}
        style={{ rotateX, rotateY }}
        className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3 transition-shadow hover:shadow-md"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Store className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">
            {name || "Your shop name"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            /shop/{slug || "your-address"}
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function CopyRow({ label, value, secret }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <p
          className={cn(
            "truncate text-sm font-semibold",
            secret && "font-mono",
          )}
        >
          {value}
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={copy}
        aria-label={`Copy ${label}`}
      >
        {done ? <Check className="text-primary" /> : <Copy />}
      </Button>
    </div>
  );
}

export function CreateShopDialog({ rootDomain }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState(null); // { id, email, password } sirf memory mein, band hote hi saaf
  const slugTouched = useRef(false);
  const {
    control,
    handleSubmit,
    setValue,
    reset,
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

  function close() {
    setOpen(false);
    setCreated(null);
    slugTouched.current = false;
    reset();
  }

  async function onSubmit(values) {
    const res = await createShopAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Shop created");
    setCreated({
      id: res.data.tenantId,
      email: values.ownerEmail,
      password: values.password,
    });
    router.refresh();
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const text = (name, label, props = {}, description) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`cs-${name}`}>{label}</FieldLabel>
          <Input
            {...field}
            id={`cs-${name}`}
            {...props}
            onChange={(e) => {
              if (name === "slug") {
                slugTouched.current = true;
                field.onChange(slugify(e.target.value));
                return;
              }
              field.onChange(e);
              if (name === "shopName" && !slugTouched.current)
                setValue("slug", slugify(e.target.value), {
                  shouldValidate: false,
                });
            }}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} className="group/cs">
        <Plus className="size-4 transition-transform duration-300 group-hover/cs:rotate-90" />{" "}
        Create shop
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (isSubmitting) return;
          if (o) setOpen(true);
          else close();
        }}
      >
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          {created ? (
            <>
              <DialogHeader>
                <DialogTitle>Shop is ready</DialogTitle>
                <DialogDescription>
                  Share these with the owner now. The password is not shown
                  again after you close this.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <CopyRow
                  label="Store link"
                  value={`${origin}/shop/${created.id}`}
                />
                <CopyRow
                  label="Admin sign-in"
                  value={`${origin}/shop/${created.id}/admin/login`}
                />
                <CopyRow label="Owner email" value={created.email} />
                <CopyRow
                  label="Owner password"
                  value={created.password}
                  secret
                />
              </div>
              <div className="flex justify-end">
                <Button type="button" onClick={close}>
                  Done
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Create a shop</DialogTitle>
                <DialogDescription>
                  Starts a 14-day trial. Share the owner's email and password
                  with them.
                </DialogDescription>
              </DialogHeader>
              <LinkPreview name={shopName} slug={slug} />
              <Card>
                <CardContent>
                  <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <FieldGroup>
                      {text("shopName", "Shop name", {
                        placeholder: "Ali Mobiles",
                      })}
                      {text(
                        "slug",
                        "Address",
                        { placeholder: "ali-mobiles" },
                        "Store link: /shop/<address>. Letters, numbers and dashes.",
                      )}
                      {text("ownerName", "Owner name")}
                      {text("ownerEmail", "Owner email", {
                        type: "email",
                        autoComplete: "off",
                      })}
                      <Controller
                        name="password"
                        control={control}
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <div className="flex items-center justify-between gap-2">
                              <FieldLabel htmlFor="cs-password">
                                Owner password
                              </FieldLabel>
                              <button
                                type="button"
                                onClick={() =>
                                  setValue("password", generatePassword(), {
                                    shouldValidate: true,
                                    shouldDirty: true,
                                  })
                                }
                                className="group/gen inline-flex items-center gap-1 text-xs font-semibold text-primary"
                              >
                                <Dices className="size-3.5 transition-transform duration-300 group-hover/gen:rotate-180" />
                                <span className="relative">
                                  Generate
                                  <span
                                    aria-hidden="true"
                                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/gen:scale-x-100"
                                  />
                                </span>
                              </button>
                            </div>
                            <PasswordInput
                              {...field}
                              id="cs-password"
                              autoComplete="new-password"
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
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={close}
                          disabled={isSubmitting}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={isSubmitting}
                          className="group/sub relative overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 active:scale-95"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 origin-left scale-x-0 bg-white/15 transition-transform duration-500 ease-out group-hover/sub:scale-x-100"
                          />
                          <span className="relative flex items-center gap-1.5">
                            {isSubmitting ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : null}
                            Create shop
                            {!isSubmitting && (
                              <ArrowRight className="size-4 transition-transform duration-200 group-hover/sub:translate-x-1" />
                            )}
                          </span>
                        </Button>
                      </div>
                    </FieldGroup>
                  </form>
                </CardContent>
              </Card>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
