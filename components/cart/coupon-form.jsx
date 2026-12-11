"use client";

import { useEffect } from "react";
import { apiUrl } from "@/services/firebase/tenant-path";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Loader2, Tag, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { applyCoupon, removeCoupon } from "@/store/slices/cart-slice";
import { couponSchema } from "@/lib/validations/forms";
import { cn } from "@/lib/utils";

function isTyping(el) {
  if (!el) return false;
  const t = el.tagName;
  return (
    t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable
  );
}

export function CouponForm({ subtotal, issue }) {
  const dispatch = useDispatch();
  const reduce = useReducedMotion();
  const coupon = useSelector((state) => state.cart.coupon);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(couponSchema),
    defaultValues: { code: "" },
  });

  // "K" dabane par coupon box par focus (jab coupon laga na ho aur typing na ho rahi ho).
  useEffect(() => {
    if (coupon) return;
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "k" || e.key === "K") {
        const el = document.getElementById("coupon-code");
        if (el) {
          e.preventDefault();
          el.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [coupon]);

  async function onSubmit({ code }) {
    let result;
    try {
      const res = await fetch(apiUrl("/api/coupon"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      result = await res.json();
    } catch {
      result = { ok: false, error: "Could not check the coupon. Try again." };
    }
    if (!result.ok) {
      setError("code", { message: result.error });
      return;
    }
    dispatch(applyCoupon(result.coupon));
    toast.success(`${result.coupon.code} applied`);
    reset();
  }

  return (
    <div className="[perspective:1000px]">
      <Card className="gap-4 transition-all duration-300 [transform-style:preserve-3d] hover:shadow-lg motion-safe:hover:[transform:rotateX(1deg)_translateY(-2px)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Tag className="size-4 text-primary" /> Coupon code
          </CardTitle>
          <CardDescription>
            Have a discount code? Enter it here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <AnimatePresence mode="wait" initial={false}>
            {coupon ? (
              <motion.div
                key="applied"
                initial={reduce ? false : { opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.25 }}
                className="relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-dashed border-accent/60 bg-accent/10 p-3"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full border border-accent/40 bg-card"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-2 top-1/2 size-4 -translate-y-1/2 rounded-full border border-accent/40 bg-card"
                />
                <div className="flex min-w-0 items-center gap-3 pl-2">
                  <motion.span
                    initial={reduce ? false : { scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 18,
                      delay: 0.1,
                    }}
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"
                  >
                    <Check className="size-4" />
                  </motion.span>
                  <div className="min-w-0">
                    <Badge variant="mint">{coupon.code}</Badge>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {coupon.description}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove coupon ${coupon.code}`}
                  className="group/rm"
                  onClick={() => dispatch(removeCoupon())}
                >
                  <X className="transition-transform duration-300 group-hover/rm:rotate-90" />
                </Button>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={reduce ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSubmit(onSubmit)}
                noValidate
              >
                <Controller
                  name="code"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="coupon-code" className="sr-only">
                        Coupon code
                      </FieldLabel>
                      <div className="flex gap-2">
                        <Input
                          {...field}
                          id="coupon-code"
                          placeholder="Enter code"
                          autoComplete="off"
                          className="uppercase"
                          aria-invalid={fieldState.invalid}
                          disabled={isSubmitting}
                        />
                        <Button
                          type="submit"
                          variant="secondary"
                          disabled={isSubmitting}
                          className={cn(
                            "group/ap relative overflow-hidden",
                            !reduce &&
                              "transition-transform duration-200 active:scale-95",
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 origin-left scale-x-0 bg-primary/15 transition-transform duration-500 ease-out group-hover/ap:scale-x-100"
                          />
                          <span className="relative flex items-center gap-1.5">
                            {isSubmitting && (
                              <Loader2 className="animate-spin" />
                            )}{" "}
                            Apply
                            {!isSubmitting && (
                              <ArrowRight className="size-4 transition-transform duration-300 group-hover/ap:translate-x-1" />
                            )}
                          </span>
                        </Button>
                      </div>
                      {fieldState.invalid ? (
                        <motion.div
                          key={fieldState.error?.message}
                          animate={
                            reduce ? undefined : { x: [0, -6, 6, -4, 4, 0] }
                          }
                          transition={{ duration: 0.4 }}
                        >
                          <FieldError errors={[fieldState.error]} />
                        </motion.div>
                      ) : (
                        <FieldDescription>
                          Codes are checked again when your order is confirmed.{" "}
                          <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold sm:inline">
                            K
                          </kbd>
                        </FieldDescription>
                      )}
                    </Field>
                  )}
                />
              </motion.form>
            )}
          </AnimatePresence>
          {issue && (
            <p role="alert" className="text-sm text-destructive">
              {issue}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
