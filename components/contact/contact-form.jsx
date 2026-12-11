"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { contactSchema } from "@/lib/validations/forms";
import { cn } from "@/lib/utils";

const TOPICS = [
  "Product enquiry",
  "Order support",
  "Warranty & repair",
  "Trade-in",
  "Other",
];

export function ContactForm() {
  const reduce = useReducedMotion();
  const [sent, setSent] = useState(false);
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      topic: "",
      message: "",
      consent: false,
    },
  });
  const message = watch("message");

  // "Sent" ka tick 2.5 second baad wapas Send button.
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 2500);
    return () => clearTimeout(t);
  }, [sent]);

  async function onSubmit() {
    try {
      // Real delivery (Firestore / email) Phase 04+ mein. Abhi sirf validated demo.
      await new Promise((r) => setTimeout(r, 700));
      toast.success(
        "Form validated. Message delivery will be connected in the backend phase.",
      );
      reset();
      setSent(true);
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <div className="[perspective:1100px]">
      <Card className="relative overflow-hidden transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(0.8deg)_rotateY(-0.8deg)_translateY(-2px)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-primary/10 blur-3xl"
        />
        <form
          onSubmit={handleSubmit(onSubmit)}
          onKeyDown={(e) => {
            // Ctrl/Cmd + Enter se bhejo (message box mein Enter naya line hi rehta hai).
            if (
              (e.ctrlKey || e.metaKey) &&
              e.key === "Enter" &&
              !isSubmitting
            ) {
              e.preventDefault();
              e.currentTarget.requestSubmit();
            }
          }}
          noValidate
          className="relative"
        >
          <CardHeader>
            <CardTitle className="text-xl">Send us a message</CardTitle>
            <CardDescription>
              We usually reply within one business day.
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-5">
            <FieldGroup>
              <div className="grid gap-5 sm:grid-cols-2">
                <Controller
                  name="name"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="contact-name">Full name</FieldLabel>
                      <Input
                        {...field}
                        id="contact-name"
                        autoComplete="name"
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
                  name="email"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="contact-email">Email</FieldLabel>
                      <Input
                        {...field}
                        id="contact-email"
                        type="email"
                        autoComplete="email"
                        aria-invalid={fieldState.invalid}
                        disabled={isSubmitting}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Controller
                  name="phone"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="contact-phone">
                        Phone (optional)
                      </FieldLabel>
                      <Input
                        {...field}
                        id="contact-phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="+92 300 1234567"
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
                  name="topic"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="contact-topic">Topic</FieldLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id="contact-topic"
                          aria-invalid={fieldState.invalid}
                        >
                          <SelectValue placeholder="Choose a topic" />
                        </SelectTrigger>
                        <SelectContent>
                          {TOPICS.map((t) => (
                            <SelectItem key={t} value={t}>
                              {t}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
              </div>

              <Controller
                name="message"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="contact-message">Message</FieldLabel>
                    <Textarea
                      {...field}
                      id="contact-message"
                      rows={5}
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    <FieldDescription className="flex justify-between gap-2">
                      <span>
                        Include the product name or order number if relevant.
                      </span>
                      <span className="tabular-nums">
                        {(message ?? "").length}
                      </span>
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="consent"
                control={control}
                render={({ field, fieldState }) => (
                  <Field
                    orientation="horizontal"
                    data-invalid={fieldState.invalid}
                    className="items-start"
                  >
                    <Checkbox
                      id="contact-consent"
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    <div className="flex flex-col gap-1.5">
                      <FieldLabel
                        htmlFor="contact-consent"
                        className="font-normal"
                      >
                        I agree to be contacted about my enquiry.
                      </FieldLabel>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </div>
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
          <CardFooter className="mt-6 flex-wrap gap-3">
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className={cn(
                "group/send relative overflow-hidden",
                !reduce &&
                  "transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95",
              )}
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/send:scale-x-100"
              />
              <span className="relative flex items-center gap-2">
                <AnimatePresence mode="wait" initial={false}>
                  {isSubmitting ? (
                    <motion.span
                      key="load"
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <Loader2 className="animate-spin" />
                    </motion.span>
                  ) : sent ? (
                    <motion.span
                      key="done"
                      initial={reduce ? false : { scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <Check />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="send"
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={reduce ? undefined : { x: 24, y: -24, opacity: 0 }}
                    >
                      <Send className="transition-transform duration-300 group-hover/send:-rotate-12 group-hover/send:translate-x-0.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
                {isSubmitting ? "Sending..." : sent ? "Done" : "Send message"}
                {!isSubmitting && !sent && (
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover/send:translate-x-1.5" />
                )}
              </span>
            </Button>
            <p className="hidden text-xs text-muted-foreground sm:block">
              or press{" "}
              <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">
                Ctrl
              </kbd>
              +
              <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">
                Enter
              </kbd>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
