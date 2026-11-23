"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch, useSelector } from "react-redux";
import { Banknote, CreditCard, Info, Loader2, Lock, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
          <Input {...field} id={`co-${name}`} aria-invalid={fieldState.invalid} {...inputProps} />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function CheckoutClient() {
  const router = useRouter();
  const base = useBase();
  const dispatch = useDispatch();
  const { items, coupon, hydrated: storeReady } = useSelector((state) => state.cart);
  const hydrated = useHydrated() && storeReady;
  const [placed, setPlaced] = useState(false);
  const { user, loading: authLoading, configured } = useAuth();
  const site = useSite();
  const methods = PAYMENT_IDS.filter((id) => (site.payments ? site.payments[id]?.enabled : id === "cod"));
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
    if (!getValues("name") && user.displayName) setValue("name", user.displayName);
  }, [user, getValues, setValue]);

  const method = watch("paymentMethod");
  const cfg = site.payments?.[method];

  async function onSubmit(values) {
    if (method !== "cod" && (values.paymentRef ?? "").trim().length < 4) {
      setError("paymentRef", { message: "Enter the transaction ID of your payment" });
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
        paymentMethod: PAYMENT_METHODS[values.paymentMethod]?.label ?? "Cash on Delivery",
        paymentStatus: values.paymentMethod === "cod" ? "Unpaid - pay on delivery" : "Awaiting payment verification",
        customer: { name: values.name, email: values.email, phone: values.phone },
        address: {
          line: values.address,
          city: values.city,
          province: values.province,
          postalCode: values.postalCode || "",
        },
        notes: values.notes || "",
        couponCode: totals.discount > 0 || coupon?.type === "freeship" ? coupon?.code ?? null : null,
        items,
        totals,
      };
      setPlaced(true);
      dispatch(orderPlaced(order));
      dispatch(clearCart());
      toast.success("Order saved. Review your confirmation.");
      router.push("/checkout/confirmation");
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
        customer: { name: values.name, email: values.email, phone: values.phone },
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
        toast.info("Prices were updated by the store. Please review your confirmation.");
      } else {
        toast.success("Order placed. Thank you!");
      }
      router.push("/checkout/confirmation");
    } catch (e) {
      setPlaced(false);
      if (e?.code === "UNAUTHENTICATED" || e?.code === "INVALID_TOKEN") {
        toast.error(e.message);
        router.push(`${withBase(base, "/login")}?next=${base}/checkout`);
        return;
      }
      toast.error(e?.message || "We could not place your order. Please try again.");
    }
  }

  if (!hydrated || placed || (configured && authLoading)) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]" role="status" aria-label="Loading checkout">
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
        <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Lock className="size-7" />
        </span>
        <h2 className="mt-5 text-xl font-extrabold">Sign in to place your order</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Your cart is saved. Sign in or create an account so we can confirm and track your order.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`${withBase(base, "/login")}?next=${base}/checkout`} className={cn(buttonVariants({ size: "lg" }))}>
            Sign in
          </Link>
          <Link href={`${base}/register?next=${base}/checkout`} className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
            Create account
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

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-6">
        <div role="note" className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-muted-foreground">
            {configured ? (
              <>
                <span className="font-semibold text-foreground">Secure checkout.</span> Prices and stock are confirmed by the
                store when you place the order. Card payments are not taken online.
              </>
            ) : (
              <>
                <span className="font-semibold text-foreground">Demo checkout.</span> Firebase is not configured, so your order is
                saved on this device only. No payment is taken.
              </>
            )}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Contact details</CardTitle>
            <CardDescription>We use these to confirm and deliver your order.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <TextField control={control} name="name" label="Full name" autoComplete="name" disabled={isSubmitting} />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField control={control} name="email" label="Email" type="email" autoComplete="email" disabled={isSubmitting} />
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Delivery address</CardTitle>
            <CardDescription>Where should we send your order?</CardDescription>
          </CardHeader>
          <CardContent>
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
                <TextField control={control} name="city" label="City" autoComplete="address-level2" disabled={isSubmitting} />
                <Controller
                  name="province"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="co-province">Province</FieldLabel>
                      <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                        <SelectTrigger id="co-province" aria-invalid={fieldState.invalid}>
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
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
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
                    <FieldLabel htmlFor="co-notes">Order notes (optional)</FieldLabel>
                    <Textarea {...field} id="co-notes" rows={3} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                    <FieldDescription>Delivery instructions or a preferred time.</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment method</CardTitle>
            <CardDescription>{methods.length > 1 ? "Choose how you want to pay." : "Pay when your order arrives."}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Controller
              name="paymentMethod"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <RadioGroup value={field.value} onValueChange={field.onChange} aria-label="Payment method">
                    {methods.map((id) => {
                      const Icon = id === "cod" ? Banknote : CreditCard;
                      const active = field.value === id;
                      return (
                        <label key={id} htmlFor={`pay-${id}`} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors", active && "border-primary bg-primary/5")}>
                          <RadioGroupItem id={`pay-${id}`} value={id} className="mt-0.5" />
                          <span className="flex-1">
                            <span className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-primary" /> {PAYMENT_METHODS[id].label}</span>
                            <span className="mt-1 block text-sm text-muted-foreground">
                              {id === "cod" ? "Pay in cash when your order arrives." : "Send the amount, then enter your transaction ID below."}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </RadioGroup>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            {method !== "cod" && cfg && (
              <div className="space-y-3 rounded-xl bg-muted/60 p-4 text-sm">
                <p className="font-semibold">Send {formatPrice(totals.total)} to:</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  {cfg.title && (<><dt className="text-muted-foreground">{method === "bank" ? "Bank" : "Title"}</dt><dd className="font-medium">{cfg.title}</dd></>)}
                  {cfg.name && (<><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{cfg.name}</dd></>)}
                  <dt className="text-muted-foreground">{method === "bank" ? "Account / IBAN" : "Number"}</dt><dd className="font-mono font-medium">{cfg.account}</dd>
                </dl>
                {cfg.instructions && <p className="text-muted-foreground">{cfg.instructions}</p>}
                <TextField control={control} name="paymentRef" label="Transaction ID / reference" placeholder="e.g. 1234567890" description="The shop confirms your payment before dispatch." />
              </div>
            )}
          </CardContent>
        </Card>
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
                  <Field orientation="horizontal" data-invalid={fieldState.invalid} className="items-start">
                    <Checkbox
                      id="co-terms"
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    <div className="flex flex-col gap-1.5">
                      <FieldLabel htmlFor="co-terms" className="items-start text-xs leading-snug font-normal">
                        I confirm my details are correct and agree to the delivery and return policy.
                      </FieldLabel>
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </div>
                  </Field>
                )}
              />
              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
                {isSubmitting && <Loader2 className="animate-spin" />}
                {isSubmitting ? "Placing order..." : `Place order - ${formatPrice(totals.total)}`}
              </Button>
              <Link href="/cart" className="text-center text-sm font-semibold text-primary hover:underline">
                Back to cart
              </Link>
            </>
          }
        >
          <ul className="max-h-56 space-y-3 overflow-y-auto border-t pt-4" aria-label="Items in your order">
            {items.map((i) => (
              <li key={i.key} className="flex items-center gap-3">
                <CartThumb item={i} className="size-14 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="truncate font-semibold">{i.name}</p>
                  <p className="text-muted-foreground">
                    {[i.colorName, i.storage ? formatStorage(i.storage) : null].filter(Boolean).join(" / ")} &times; {i.qty}
                  </p>
                </div>
                <span className="text-xs font-semibold">{formatPrice(i.unitPrice * i.qty)}</span>
              </li>
            ))}
          </ul>
        </OrderSummary>
      </div>
    </form>
  );
}
