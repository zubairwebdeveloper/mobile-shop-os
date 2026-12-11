"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  Loader2,
  MessageSquareText,
  Pencil,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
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
import { LoadError, LoadingList } from "@/components/account/data-states";
import { RatingInput } from "@/components/account/rating-input";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { accountAction } from "@/lib/account/client";
import { reviewSaveSchema } from "@/lib/validations/account";
import { formatDate } from "@/lib/utils/format";
import { listMyOrders } from "@/services/firebase/orders";
import { listMyReviews } from "@/services/firebase/account";

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/* ───────────────── animated button (shine + lift + press) ─────────────────
   Plain wrapper, no asChild. Works with every Button variant. */

function ShineButton({
  children,
  reduce,
  className = "",
  wrapperClassName = "",
  ...props
}) {
  return (
    <motion.span
      className={`inline-flex ${wrapperClassName}`}
      whileHover={reduce || props.disabled ? undefined : { y: -2, scale: 1.03 }}
      whileTap={reduce || props.disabled ? undefined : { scale: 0.95, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
    >
      <Button
        {...props}
        className={`group/btn relative overflow-hidden shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/25 ${className}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-[400%]"
        />
        <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
          {children}
        </span>
      </Button>
    </motion.span>
  );
}

/* ───────────────────── 3D tilt wrapper ───────────────────── */

function Tilt({ children, disabled }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 20 });
  const sy = useSpring(y, { stiffness: 220, damping: 20 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [5, -5]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-6, 6]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(380px circle at ${gx}% ${gy}%, rgba(255,255,255,0.14), transparent 55%)`;
  const [hovered, setHovered] = useState(false);

  function onMove(e) {
    if (disabled || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  }
  function reset() {
    x.set(0);
    y.set(0);
    setHovered(false);
  }

  if (disabled) return <div>{children}</div>;

  return (
    <div
      style={{ perspective: 1000 }}
      onPointerMove={onMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={reset}
    >
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        animate={{ scale: hovered ? 1.015 : 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="relative rounded-xl will-change-transform"
      >
        {children}
        <motion.div
          aria-hidden="true"
          style={{ background: glare, opacity: hovered ? 1 : 0 }}
          className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
        />
      </motion.div>
    </div>
  );
}

/* ───────────────────────── stars (display) ───────────────────────── */

function Stars({ value, reduce }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <motion.span
          key={n}
          initial={reduce ? false : { scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{
            delay: reduce ? 0 : n * 0.05,
            type: "spring",
            stiffness: 380,
            damping: 16,
          }}
          className="inline-flex"
        >
          <Star
            className={`size-4 ${n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`}
            aria-hidden="true"
          />
        </motion.span>
      ))}
    </span>
  );
}

/* ─────────────────────────── review form ─────────────────────────── */

function ReviewForm({
  choices,
  reviewedIds,
  initialProductId,
  prefill,
  onSaved,
  reduce,
}) {
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(reviewSaveSchema),
    defaultValues: {
      productId: prefill?.productId ?? initialProductId ?? "",
      rating: prefill?.rating ?? 0,
      title: prefill?.title ?? "",
      text: prefill?.text ?? "",
    },
  });

  const rating = watch("rating");
  const selected = watch("productId");

  async function onSubmit(values) {
    try {
      await accountAction("review-save", values);
      toast.success("Thanks! Your review is published.");
      reset({ productId: "", rating: 0, title: "", text: "" });
      onSaved();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const quick = choices.slice(0, 6);

  return (
    <Card
      id="review-form"
      className="h-fit border-border/60 bg-card/80 shadow-sm backdrop-blur lg:sticky lg:top-6"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <MessageSquareText className="size-4" />
            </span>
            {prefill ? "Edit your review" : "Write a review"}
          </CardTitle>
          <CardDescription>
            You can review products from delivered orders. Editing later
            replaces your review.
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            <Controller
              name="productId"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="rv-product">Product</FieldLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="rv-product">
                      <SelectValue
                        placeholder={
                          choices.length
                            ? "Choose a product"
                            : "No delivered products yet"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {choices.map((c) => (
                        <SelectItem key={c.productId} value={c.productId}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {quick.length > 1 && (
                    <div
                      className="flex flex-wrap gap-1.5 pt-1"
                      role="group"
                      aria-label="Quick pick product"
                    >
                      {quick.map((c) => (
                        <motion.button
                          key={c.productId}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() =>
                            setValue("productId", c.productId, {
                              shouldValidate: true,
                            })
                          }
                          aria-pressed={selected === c.productId}
                          whileHover={
                            reduce ? undefined : { y: -2, scale: 1.04 }
                          }
                          whileTap={reduce ? undefined : { scale: 0.94 }}
                          className={`max-w-[11rem] truncate rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                            selected === c.productId
                              ? "border-primary bg-primary/10 text-primary"
                              : "hover:border-primary/40"
                          }`}
                        >
                          {c.name}
                          {reviewedIds.has(c.productId) ? " ✓" : ""}
                        </motion.button>
                      ))}
                    </div>
                  )}
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="rating"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Rating</FieldLabel>
                  <RatingInput
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isSubmitting}
                  />
                  {rating > 0 && (
                    <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      {RATING_WORDS[rating]}
                    </p>
                  )}
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="title"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="rv-title">Title</FieldLabel>
                  <Input
                    {...field}
                    id="rv-title"
                    maxLength={80}
                    aria-invalid={fieldState.invalid}
                    disabled={isSubmitting}
                  />
                  <p className="text-right text-xs tabular-nums text-muted-foreground">
                    {String(field.value ?? "").length}/80
                  </p>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="text"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="rv-text">Your review</FieldLabel>
                  <Textarea
                    {...field}
                    id="rv-text"
                    rows={4}
                    maxLength={600}
                    aria-invalid={fieldState.invalid}
                    disabled={isSubmitting}
                  />
                  <p className="text-right text-xs tabular-nums text-muted-foreground">
                    {String(field.value ?? "").length}/600
                  </p>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <ShineButton
              type="submit"
              reduce={reduce}
              disabled={isSubmitting || choices.length === 0}
              wrapperClassName="w-full"
              className="w-full"
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}{" "}
              Publish review
            </ShineButton>
          </FieldGroup>
        </CardContent>
      </form>
    </Card>
  );
}

/* ─────────────────────────── one review ─────────────────────────── */

function ReviewCard({ r, reduce, onDelete, onEdit }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function doDelete() {
    setBusy(true);
    await onDelete(r.productId);
    setBusy(false);
    setConfirming(false);
  }

  return (
    <Tilt disabled={reduce || confirming || busy}>
      <Card className="overflow-hidden border-border/60 bg-card/80 shadow-sm backdrop-blur transition-shadow hover:shadow-xl">
        <CardHeader
          style={{ transform: reduce ? undefined : "translateZ(24px)" }}
        >
          <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
            {r.productName}
            <span className="flex items-center gap-2">
              {r.status === "hidden" && (
                <Badge variant="outline">Hidden by the shop</Badge>
              )}
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <Stars value={r.rating} reduce={reduce} />
                {r.rating}/5
              </span>
            </span>
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            {r.createdAt ? formatDate(r.createdAt) : ""}
          </p>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div style={{ transform: reduce ? undefined : "translateZ(14px)" }}>
            <p className="font-semibold">{r.title}</p>
            <p className="text-muted-foreground">{r.text}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!confirming ? (
              <>
                <ShineButton
                  type="button"
                  variant="outline"
                  size="sm"
                  reduce={reduce}
                  onClick={() => onEdit(r)}
                >
                  <Pencil className="size-4" /> Edit
                </ShineButton>
                <ShineButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  reduce={reduce}
                  onClick={() => setConfirming(true)}
                >
                  <Trash2 className="size-4" /> Delete
                </ShineButton>
              </>
            ) : (
              <>
                <span className="text-xs text-muted-foreground">
                  Delete this review?
                </span>
                <ShineButton
                  type="button"
                  variant="destructive"
                  size="sm"
                  reduce={reduce}
                  disabled={busy}
                  onClick={doDelete}
                >
                  {busy && <Loader2 className="size-3.5 animate-spin" />} Yes,
                  delete
                </ShineButton>
                <ShineButton
                  type="button"
                  variant="outline"
                  size="sm"
                  reduce={reduce}
                  disabled={busy}
                  onClick={() => setConfirming(false)}
                >
                  Keep it
                </ShineButton>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </Tilt>
  );
}

/* ─────────────────────────────── main ─────────────────────────────── */

export function ReviewsClient() {
  const { user } = useAuth();
  const reduce = useReducedMotion();
  const initialProduct = useSearchParams().get("product") ?? "";
  const reviews = useOwnData(() => listMyReviews(user.uid), [user.uid]);
  const orders = useOwnData(() => listMyOrders(user.uid, 50), [user.uid]);
  const [query, setQuery] = useState("");
  const [stars, setStars] = useState(0); // 0 = all
  const [prefill, setPrefill] = useState(null);

  // Delivered orders ke products (duplicate nahi).
  const choices = useMemo(() => {
    const seen = new Map();
    for (const o of orders.data ?? []) {
      if (o.status !== "Delivered") continue;
      for (const i of o.items)
        if (!seen.has(i.productId))
          seen.set(i.productId, { productId: i.productId, name: i.name });
    }
    return [...seen.values()];
  }, [orders.data]);

  const list = reviews.data ?? [];
  const reviewedIds = useMemo(
    () => new Set(list.map((r) => r.productId)),
    [list],
  );
  const awaiting = choices.filter((c) => !reviewedIds.has(c.productId)).length;
  const average = list.length
    ? list.reduce((s, r) => s + (Number(r.rating) || 0), 0) / list.length
    : 0;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((r) => {
      if (stars && r.rating !== stars) return false;
      if (!q) return true;
      return [r.productName, r.title, r.text].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      );
    });
  }, [list, query, stars]);

  async function remove(productId) {
    try {
      await accountAction("review-delete", { productId });
      toast.success("Review deleted.");
      reviews.reload();
    } catch (e) {
      toast.error(e.message);
    }
  }

  function edit(r) {
    setPrefill({
      nonce: Date.now(),
      productId: r.productId,
      rating: r.rating,
      title: r.title,
      text: r.text,
    });
    document
      .getElementById("review-form")
      ?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "start",
      });
  }

  if (reviews.status === "loading" || orders.status === "loading")
    return <LoadingList />;
  if (reviews.status === "error" || orders.status === "error")
    return <LoadError />;

  const STATS = [
    { label: "Your reviews", value: list.length },
    { label: "Average rating", value: list.length ? average.toFixed(1) : "-" },
    { label: "Awaiting review", value: awaiting },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-4">
        {/* stats */}
        <div className="grid grid-cols-3 gap-3">
          {STATS.map((s) => (
            <motion.div
              key={s.label}
              whileHover={reduce ? undefined : { y: -3 }}
              className="rounded-xl border bg-card/60 p-3"
            >
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-bold tabular-nums">{s.value}</p>
            </motion.div>
          ))}
        </div>

        {/* tools */}
        {list.length > 2 && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search product or review text…"
                aria-label="Search your reviews"
                className="pl-9 pr-9"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Filter by rating"
            >
              {[0, 5, 4, 3, 2, 1].map((n) => (
                <motion.button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  aria-pressed={stars === n}
                  whileHover={reduce ? undefined : { y: -2 }}
                  whileTap={reduce ? undefined : { scale: 0.95 }}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    stars === n
                      ? "border-primary bg-primary/10 text-primary"
                      : "hover:border-primary/40"
                  }`}
                >
                  {n === 0 ? (
                    "All"
                  ) : (
                    <>
                      {n}{" "}
                      <Star
                        className="size-3 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* list */}
        {list.length === 0 ? (
          <div className="grid place-items-center rounded-xl border border-dashed py-12 text-center">
            <Star className="mb-2 size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              You have not written any reviews yet.
            </p>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
            Koi review match nahi hui.{" "}
            <button
              type="button"
              className="font-semibold text-primary hover:underline"
              onClick={() => {
                setQuery("");
                setStars(0);
              }}
            >
              Filters reset karein
            </button>
          </div>
        ) : (
          <ul className="space-y-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((r, i) => (
                <motion.li
                  key={r.id}
                  layout={reduce ? false : "position"}
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: 0.3,
                    delay: reduce ? 0 : Math.min(i * 0.04, 0.24),
                  }}
                >
                  <ReviewCard
                    r={r}
                    reduce={reduce}
                    onDelete={remove}
                    onEdit={edit}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <ReviewForm
        key={`${initialProduct}|${prefill?.nonce ?? 0}`}
        choices={choices}
        reviewedIds={reviewedIds}
        initialProductId={initialProduct}
        prefill={prefill}
        onSaved={() => {
          setPrefill(null);
          reviews.reload();
        }}
        reduce={reduce}
      />
    </div>
  );
}
