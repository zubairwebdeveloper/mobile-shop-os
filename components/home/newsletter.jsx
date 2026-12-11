"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { BellRing, Check, Loader2, Mail, Percent, Rocket } from "lucide-react";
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
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Reveal } from "@/components/animations/reveal";
import { newsletterSchema } from "@/lib/validations/forms";

// Same wording as the heading above, shown as small chips.
const PERKS = [
  { icon: Rocket, label: "Launch alerts" },
  { icon: Percent, label: "Exclusive deals" },
  { icon: BellRing, label: "Once a week" },
];

export function Newsletter() {
  const reduce = useReducedMotion();
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "" },
  });

  // Live "looks valid" hint using the same schema the form submits with.
  const email = watch("email");
  const looksValid =
    email.length > 0 && newsletterSchema.safeParse({ email }).success;

  /* 3D tilt for the card (mouse only) */
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 22 });
  const sy = useSpring(y, { stiffness: 200, damping: 22 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [3, -3]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-4, 4]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glow = useMotionTemplate`radial-gradient(420px circle at ${gx}% ${gy}%, rgb(37 99 235 / 0.1), transparent 60%)`;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  function onMove(e) {
    if (reduce || focused || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  }
  function onLeave() {
    x.set(0);
    y.set(0);
    setHovered(false);
  }

  async function onSubmit() {
    // Backend subscription Phase 04 mein connect hogi. Abhi sirf validation demo.
    await new Promise((r) => setTimeout(r, 600));
    toast.success(
      "Email looks good! Newsletter delivery will be connected with the backend phase.",
    );
    reset();
  }

  return (
    <section
      className="container-page mt-24"
      aria-labelledby="newsletter-heading"
    >
      <Reveal>
        <div
          style={{ perspective: 1100 }}
          onPointerMove={onMove}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={onLeave}
        >
          <motion.div
            style={
              reduce
                ? undefined
                : { rotateX, rotateY, transformStyle: "preserve-3d" }
            }
            className="relative mx-auto max-w-3xl will-change-transform"
          >
            <Card className="relative overflow-hidden transition-shadow duration-300 hover:shadow-xl hover:shadow-primary/10">
              {!reduce && (
                <motion.div
                  aria-hidden="true"
                  style={{ background: glow, opacity: hovered ? 1 : 0 }}
                  className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 left-1/2 size-48 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
              />

              <CardHeader className="relative items-center text-center">
                <motion.span
                  animate={
                    reduce ? undefined : { y: [0, -5, 0], rotate: [0, -4, 0] }
                  }
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="mb-2 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary shadow-md shadow-primary/20"
                  style={reduce ? undefined : { transform: "translateZ(30px)" }}
                >
                  <Mail className="size-6" />
                </motion.span>
                <CardTitle id="newsletter-heading" className="text-2xl">
                  Get launch alerts and exclusive deals
                </CardTitle>
                <CardDescription>
                  One short email a week. Unsubscribe any time.
                </CardDescription>

                <ul
                  className="mt-3 flex flex-wrap justify-center gap-2"
                  aria-label="What you get"
                >
                  {PERKS.map(({ icon: Icon, label }, i) => (
                    <motion.li
                      key={label}
                      initial={reduce ? false : { opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{
                        delay: reduce ? 0 : 0.15 + i * 0.08,
                        duration: 0.4,
                      }}
                      whileHover={reduce ? undefined : { y: -2, scale: 1.05 }}
                      className="inline-flex items-center gap-1.5 rounded-full border bg-muted/60 px-3 py-1 text-xs font-medium"
                    >
                      <Icon
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                      {label}
                    </motion.li>
                  ))}
                </ul>
              </CardHeader>

              <CardContent className="relative">
                <form
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  className="mx-auto max-w-md"
                  onFocusCapture={() => setFocused(true)}
                  onBlurCapture={() => setFocused(false)}
                >
                  <Controller
                    name="email"
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="newsletter-email">
                          Email address
                        </FieldLabel>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <div className="relative flex-1">
                            <Input
                              {...field}
                              id="newsletter-email"
                              type="email"
                              autoComplete="email"
                              placeholder="you@example.com"
                              aria-invalid={fieldState.invalid}
                              disabled={isSubmitting}
                              className="pr-9"
                            />
                            {looksValid && !fieldState.invalid && (
                              <motion.span
                                initial={reduce ? false : { scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{
                                  type: "spring",
                                  stiffness: 500,
                                  damping: 18,
                                }}
                                className="pointer-events-none absolute top-1/2 right-2.5 grid size-5 -translate-y-1/2 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              >
                                <Check className="size-3.5" />
                              </motion.span>
                            )}
                          </div>
                          <motion.span
                            className="inline-flex"
                            whileHover={
                              reduce || isSubmitting
                                ? undefined
                                : { y: -2, scale: 1.03 }
                            }
                            whileTap={
                              reduce || isSubmitting
                                ? undefined
                                : { scale: 0.95, y: 0 }
                            }
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 22,
                            }}
                          >
                            <Button
                              type="submit"
                              disabled={isSubmitting}
                              className="group/btn relative w-full overflow-hidden shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/25"
                            >
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-[400%]"
                              />
                              <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                                {isSubmitting && (
                                  <Loader2 className="animate-spin" />
                                )}{" "}
                                Subscribe
                              </span>
                            </Button>
                          </motion.span>
                        </div>
                        <FieldDescription>
                          We never share your email.
                        </FieldDescription>
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </Reveal>
    </section>
  );
}
