"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  Copy,
  Info,
  Loader2,
  Lock,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { OrderSummary } from "@/components/cart/order-summary";
import { CartThumb } from "@/components/cart/cart-thumb";
import { EmptyState } from "@/components/shared/empty-state";
import { useBase, useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { PAYMENT_IDS, PAYMENT_METHODS } from "@/lib/payments/methods";
import { useAuth } from "@/features/auth/auth-provider";
import { newClientRequestId, placeOrder } from "@/features/orders/place-order";
import { cn } from "@/lib/utils";
import { calcTotals } from "@/lib/cart/pricing";
import { PROVINCES } from "@/lib/constants/commerce";
import { checkoutSchema } from "@/lib/validations/forms";
import { formatPrice, formatStorage } from "@/lib/utils/format";
import { clearCart } from "@/store/slices/cart-slice";
import { orderPlaced } from "@/store/slices/orders-slice";
import { useHydrated } from "@/hooks/use-hydrated";

function makeReference() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `ZM-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function TextField({ control, name, label, description, ...inputProps }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`co-${name}`}>{label}</FieldLabel>
          <Input
            {...field}
            id={`co-${name}`}
            aria-invalid={fieldState.invalid}
            {...inputProps}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

// Numbered section card (steps asli sequence hain: details -> address -> payment). Poora hone par tick.
function Section({ n, title, description, done, index, children }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="[perspective:1100px]"
    >
      <Card className="transition-all duration-300 [transform-style:preserve-3d] hover:shadow-lg motion-safe:hover:[transform:rotateX(0.8deg)_translateY(-2px)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-bold transition-colors duration-500",
                done
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground",
              )}
            >
              {done ? <Check className="size-4" /> : n}
            </span>
            {title}
          </CardTitle>
          <CardDescription className="pl-11">{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </motion.div>
  );
}

function CopyButton({ value, label }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(String(value));
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error("Could not copy. Select the number and copy it manually.");
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="group/cp inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {done ? (
        <Check className="size-3.5 text-primary" />
      ) : (
        <Copy className="size-3.5 transition-transform duration-300 group-hover/cp:scale-110" />
      )}
    </button>
  );
}

export function CheckoutClient() {
  const router = useRouter();
  const base = useBase();
  const reduce = useReducedMotion();
  const dispatch = useDispatch();
  const {
    items,
    coupon,
    hydrated: storeReady,
  } = useSelector((state) => state.cart);
  const hydrated = useHydrated() && storeReady;
  const [placed, setPlaced] = useState(false);
  const { user, loading: authLoading, configured } = useAuth();
  const site = useSite();
  const methods = PAYMENT_IDS.filter((id) =>
    site.payments ? site.payments[id]?.enabled : id === "cod",
  );
  const requestId = useRef(null); // retry par wahi id (idempotency); success par reset
  const totals = useMemo(() => calcTotals(items, coupon), [items, coupon]);

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    watch,
    setError,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      province: "",
      postalCode: "",
      notes: "",
      paymentMethod: "cod",
      paymentRef: "",
      acceptTerms: false,
    },
  });

  // Signed-in user ka naam/email prefill (agar user ne abhi kuch likha nahi).
  useEffect(() => {
    if (!user) return;
    if (!getValues("email") && user.email) setValue("email", user.email);
    if (!getValues("name") && user.displayName)
      setValue("name", user.displayName);
  }, [user, getValues, setValue]);

  const w = watch();
  const method = w.paymentMethod;
  const cfg = site.payments?.[method];

  // Sirf progress ka ishara (asli validation submit par schema karta hai).
  const contactDone = !!(w.name?.trim() && w.email?.trim() && w.phone?.trim());
  const addressDone = !!(w.address?.trim() && w.city?.trim() && w.province);
  const paymentDone =
    method === "cod" || (w.paymentRef ?? "").trim().length >= 4;

  async function onSubmit(values) {
    if (method !== "cod" && (values.paymentRef ?? "").trim().length < 4) {
      setError("paymentRef", {
        message: "Enter the transaction ID of your payment",
      });
      return;
    }
    if (configured) return submitToServer(values);
    try {
      await new Promise((r) => setTimeout(r, 600));
      const reference = makeReference();
      const order = {
        id: reference,
        reference,
        createdAt: new Date().toISOString(),
        status: "Pending (saved on this device only)",
        paymentMethod:
          PAYMENT_METHODS[values.paymentMethod]?.label ?? "Cash on Delivery",
        paymentStatus:
          values.paymentMethod === "cod"
            ? "Unpaid - pay on delivery"
            : "Awaiting payment verification",
        customer: {
          name: values.name,
          email: values.email,
          phone: values.phone,
        },
        address: {
          line: values.address,
          city: values.city,
          province: values.province,
          postalCode: values.postalCode || "",
        },
        notes: values.notes || "",
        couponCode:
          totals.discount > 0 || coupon?.type === "freeship"
            ? (coupon?.code ?? null)
            : null,
        items,
        totals,
      };
      setPlaced(true);
      dispatch(orderPlaced(order));
      dispatch(clearCart());
      toast.success("Order saved. Review your confirmation.");
      router.push(withBase(base, "/checkout/confirmation"));
    } catch {
      setPlaced(false);
      toast.error("We could not place your order. Please try again.");
    }
  }

  async function submitToServer(values) {
    requestId.current ??= newClientRequestId();
    try {
      const order = await placeOrder({
        clientRequestId: requestId.current,
        items: items.map((i) => ({
          productId: i.productId,
          colorName: i.colorName,
          ram: i.ram ?? null,
          storage: i.storage ?? null,
          qty: i.qty,
        })),
        couponCode: coupon?.code ?? null,
        customer: {
          name: values.name,
          email: values.email,
          phone: values.phone,
        },
        address: {
          line: values.address,
          city: values.city,
          province: values.province,
          postalCode: values.postalCode || "",
        },
        notes: values.notes || "",
        paymentMethod: values.paymentMethod,
        paymentRef: values.paymentRef || "",
      });
      requestId.current = null;
      setPlaced(true);
      dispatch(orderPlaced(order));
      dispatch(clearCart());
      if (order.totals.total !== totals.total) {
        toast.info(
          "Prices were updated by the store. Please review your confirmation.",
        );
      } else {
        toast.success("Order placed. Thank you!");
      }
      router.push(withBase(base, "/checkout/confirmation"));
    } catch (e) {
      setPlaced(false);
      if (e?.code === "UNAUTHENTICATED" || e?.code === "INVALID_TOKEN") {
        toast.error(e.message);
        router.push(`${withBase(base, "/login")}?next=${base}/checkout`);
        return;
      }
      toast.error(
        e?.message || "We could not place your order. Please try again.",
      );
    }
  }

  if (!hydrated || placed || (configured && authLoading)) {
    return (
      <div
        className="grid gap-8 lg:grid-cols-[1fr_24rem]"
        role="status"
        aria-label="Loading checkout"
      >
        <div className="space-y-5">
          <Skeleton className="h-64" />
          <Skeleton className="h-80" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (configured && !user && items.length > 0) {
    return (
      <div className="grid place-items-center rounded-3xl border border-dashed px-6 py-16 text-center">
        <motion.span
          initial={reduce ? false : { scale: 0.6, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 16 }}
          className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"
        >
          <Lock className="size-7" />
        </motion.span>
        <h2 className="mt-5 text-xl font-extrabold">
          Sign in to place your order
        </h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Your cart is saved. Sign in or create an account so we can confirm and
          track your order.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`${withBase(base, "/login")}?next=${base}/checkout`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "group/si relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95",
            )}
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/si:scale-x-100"
            />
            <span className="relative flex items-center gap-2">
              Sign in{" "}
              <ArrowRight className="transition-transform duration-300 group-hover/si:translate-x-1.5" />
            </span>
          </Link>
          <Link
            href={`${withBase(base, "/register")}?next=${base}/checkout`}
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "group/rg",
            )}
          >
            <span className="relative">
              Create account
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/rg:scale-x-100"
              />
            </span>
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Nothing to check out"
        description="Your cart is empty. Add a product first, then come back here."
        href="/shop"
        actionLabel="Browse products"
      />
    );
  }

  const STEPS = [
    ["Details", contactDone],
    ["Delivery", addressDone],
    ["Payment", paymentDone],
    ["Confirm", !!w.acceptTerms && contactDone && addressDone && paymentDone],
  ];

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      onKeyDown={(e) => {
        // Ctrl/Cmd + Enter se order place (Enter akela sirf field ke liye).
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !isSubmitting) {
          e.preventDefault();
          e.currentTarget.requestSubmit();
        }
      }}
      noValidate
      className="grid gap-8 lg:grid-cols-[1fr_24rem]"
    >
      <div className="space-y-6">
        <ol
          aria-label="Checkout progress"
          className="flex items-center gap-1.5 rounded-2xl border bg-card p-3"
        >
          {STEPS.map(([label, done], i) => (
            <li
              key={label}
              className="flex flex-1 items-center gap-1.5 last:flex-none"
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold transition-colors duration-500",
                  done
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  done ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="relative h-0.5 flex-1 overflow-hidden rounded bg-border"
                >
                  <span
                    className={cn(
                      "absolute inset-0 origin-left bg-primary transition-transform duration-700",
                      done ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </span>
              )}
            </li>
          ))}
        </ol>

        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-sm"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-muted-foreground">
            {configured ? (
              <>
                <span className="font-semibold text-foreground">
                  Secure checkout.
                </span>{" "}
                Prices and stock are confirmed by the store when you place the
                order. Card payments are not taken online.
              </>
            ) : (
              <>
                <span className="font-semibold text-foreground">
                  Demo checkout.
                </span>{" "}
                Firebase is not configured, so your order is saved on this
                device only. No payment is taken.
              </>
            )}
          </p>
        </div>

        <Section
          n={1}
          index={0}
          done={contactDone}
          title="Contact details"
          description="We use these to confirm and deliver your order."
        >
          <FieldGroup>
            <TextField
              control={control}
              name="name"
              label="Full name"
              autoComplete="name"
              disabled={isSubmitting}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                control={control}
                name="email"
                label="Email"
                type="email"
                autoComplete="email"
                disabled={isSubmitting}
              />
              <TextField
                control={control}
                name="phone"
                label="Mobile number"
                type="tel"
                autoComplete="tel"
                placeholder="0300 1234567"
                disabled={isSubmitting}
              />
            </div>
          </FieldGroup>
        </Section>

        <Section
          n={2}
          index={1}
          done={addressDone}
          title="Delivery address"
          description="Where should we send your order?"
        >
          <FieldGroup>
            <TextField
              control={control}
              name="address"
              label="Street address"
              autoComplete="street-address"
              description="House / flat number, street and area."
              disabled={isSubmitting}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                control={control}
                name="city"
                label="City"
                autoComplete="address-level2"
                disabled={isSubmitting}
              />
              <Controller
                name="province"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="co-province">Province</FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger
                        id="co-province"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select province" />
                      </SelectTrigger>
                      <SelectContent>
                        {PROVINCES.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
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
            <TextField
              control={control}
              name="postalCode"
              label="Postal code (optional)"
              inputMode="numeric"
              autoComplete="postal-code"
              disabled={isSubmitting}
            />
            <Controller
              name="notes"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="co-notes">
                    Order notes (optional)
                  </FieldLabel>
                  <Textarea
                    {...field}
                    id="co-notes"
                    rows={3}
                    aria-invalid={fieldState.invalid}
                    disabled={isSubmitting}
                  />
                  <FieldDescription>
                    Delivery instructions or a preferred time.
                  </FieldDescription>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </Section>

        <Section
          n={3}
          index={2}
          done={paymentDone}
          title="Payment method"
          description={
            methods.length > 1
              ? "Choose how you want to pay."
              : "Pay when your order arrives."
          }
        >
          <div className="space-y-4">
            <Controller
              name="paymentMethod"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    aria-label="Payment method"
                  >
                    {methods.map((id) => {
                      const Icon = id === "cod" ? Banknote : CreditCard;
                      const active = field.value === id;
                      return (
                        <label
                          key={id}
                          htmlFor={`pay-${id}`}
                          className="group/pm relative isolate flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                        >
                          {active && (
                            <motion.span
                              layoutId={reduce ? undefined : "pay-active"}
                              transition={{
                                type: "spring",
                                stiffness: 400,
                                damping: 32,
                              }}
                              className="absolute inset-0 -z-10 rounded-xl border-2 border-primary bg-primary/5"
                            />
                          )}
                          <RadioGroupItem
                            id={`pay-${id}`}
                            value={id}
                            className="mt-0.5"
                          />
                          <span className="flex-1">
                            <span className="flex items-center gap-2 font-semibold">
                              <Icon className="size-4 text-primary transition-transform duration-300 group-hover/pm:scale-110" />{" "}
                              {PAYMENT_METHODS[id].label}
                            </span>
                            <span className="mt-1 block text-sm text-muted-foreground">
                              {id === "cod"
                                ? "Pay in cash when your order arrives."
                                : "Send the amount, then enter your transaction ID below."}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </RadioGroup>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <AnimatePresence initial={false}>
              {method !== "cod" && cfg && (
                <motion.div
                  key={method}
                  initial={reduce ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduce ? undefined : { opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="space-y-3 rounded-xl bg-muted/60 p-4 text-sm">
                    <p className="font-semibold">
                      Send {formatPrice(totals.total)} to:
                    </p>
                    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1">
                      {cfg.title && (
                        <>
                          <dt className="text-muted-foreground">
                            {method === "bank" ? "Bank" : "Title"}
                          </dt>
                          <dd className="font-medium">{cfg.title}</dd>
                        </>
                      )}
                      {cfg.name && (
                        <>
                          <dt className="text-muted-foreground">Name</dt>
                          <dd className="font-medium">{cfg.name}</dd>
                        </>
                      )}
                      <dt className="text-muted-foreground">
                        {method === "bank" ? "Account / IBAN" : "Number"}
                      </dt>
                      <dd className="flex items-center gap-1 font-mono font-medium">
                        {cfg.account}{" "}
                        <CopyButton
                          value={cfg.account}
                          label={
                            method === "bank" ? "account number" : "number"
                          }
                        />
                      </dd>
                    </dl>
                    {cfg.instructions && (
                      <p className="text-muted-foreground">
                        {cfg.instructions}
                      </p>
                    )}
                    <TextField
                      control={control}
                      name="paymentRef"
                      label="Transaction ID / reference"
                      placeholder="e.g. 1234567890"
                      description="The shop confirms your payment before dispatch."
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Section>
      </div>

      <div>
        <OrderSummary
          totals={totals}
          coupon={coupon}
          footer={
            <>
              <Controller
                name="acceptTerms"
                control={control}
                render={({ field, fieldState }) => (
                  <Field
                    orientation="horizontal"
                    data-invalid={fieldState.invalid}
                    className="items-start"
                  >
                    <Checkbox
                      id="co-terms"
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    <div className="flex flex-col gap-1.5">
                      <FieldLabel
                        htmlFor="co-terms"
                        className="items-start text-xs leading-snug font-normal"
                      >
                        I confirm my details are correct and agree to the
                        delivery and return policy.
                      </FieldLabel>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </div>
                  </Field>
                )}
              />
              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="group/po relative w-full overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/po:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  {isSubmitting ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Lock className="size-4" />
                  )}
                  {isSubmitting
                    ? "Placing order..."
                    : `Place order - ${formatPrice(totals.total)}`}
                  {!isSubmitting && (
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover/po:translate-x-1.5" />
                  )}
                </span>
              </Button>
              <p className="hidden text-center text-[11px] text-muted-foreground lg:block">
                or press{" "}
                <kbd className="rounded border bg-card px-1 font-mono text-[10px]">
                  Ctrl
                </kbd>
                +
                <kbd className="rounded border bg-card px-1 font-mono text-[10px]">
                  Enter
                </kbd>
              </p>
              <Link
                href={withBase(base, "/cart")}
                className="group/bk text-center text-sm font-semibold text-primary"
              >
                <span className="relative">
                  Back to cart
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/bk:scale-x-100"
                  />
                </span>
              </Link>
            </>
          }
        >
          <ul
            className="max-h-56 space-y-3 overflow-y-auto border-t pt-4"
            aria-label="Items in your order"
          >
            {items.map((i) => (
              <li key={i.key} className="group/it flex items-center gap-3">
                <CartThumb item={i} className="size-14 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="truncate font-semibold">{i.name}</p>
                  <p className="text-muted-foreground">
                    {[i.colorName, i.storage ? formatStorage(i.storage) : null]
                      .filter(Boolean)
                      .join(" / ")}{" "}
                    &times; {i.qty}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums">
                  {formatPrice(i.unitPrice * i.qty)}
                </span>
              </li>
            ))}
          </ul>
        </OrderSummary>
      </div>
    </form>
  );
}
