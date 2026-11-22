"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

function ReviewForm({ choices, initialProductId, onSaved }) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(reviewSaveSchema),
    defaultValues: { productId: initialProductId ?? "", rating: 0, title: "", text: "" },
  });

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

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className="text-base">Write a review</CardTitle>
          <CardDescription>You can review products from delivered orders. Editing later replaces your review.</CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            <Controller name="productId" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="rv-product">Product</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                  <SelectTrigger id="rv-product"><SelectValue placeholder={choices.length ? "Choose a product" : "No delivered products yet"} /></SelectTrigger>
                  <SelectContent>{choices.map((c) => <SelectItem key={c.productId} value={c.productId}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Controller name="rating" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Rating</FieldLabel>
                <RatingInput value={field.value} onChange={field.onChange} disabled={isSubmitting} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Controller name="title" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="rv-title">Title</FieldLabel>
                <Input {...field} id="rv-title" maxLength={80} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Controller name="text" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="rv-text">Your review</FieldLabel>
                <Textarea {...field} id="rv-text" rows={4} maxLength={600} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Button type="submit" disabled={isSubmitting || choices.length === 0}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />} Publish review
            </Button>
          </FieldGroup>
        </CardContent>
      </form>
    </Card>
  );
}

export function ReviewsClient() {
  const { user } = useAuth();
  const initialProduct = useSearchParams().get("product") ?? "";
  const reviews = useOwnData(() => listMyReviews(user.uid), [user.uid]);
  const orders = useOwnData(() => listMyOrders(user.uid, 50), [user.uid]);

  // Delivered orders ke products (duplicate nahi).
  const choices = useMemo(() => {
    const seen = new Map();
    for (const o of orders.data ?? []) {
      if (o.status !== "Delivered") continue;
      for (const i of o.items) if (!seen.has(i.productId)) seen.set(i.productId, { productId: i.productId, name: i.name });
    }
    return [...seen.values()];
  }, [orders.data]);

  async function remove(productId) {
    try {
      await accountAction("review-delete", { productId });
      toast.success("Review deleted.");
      reviews.reload();
    } catch (e) {
      toast.error(e.message);
    }
  }

  if (reviews.status === "loading" || orders.status === "loading") return <LoadingList />;
  if (reviews.status === "error" || orders.status === "error") return <LoadError />;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <ul className="space-y-4">
        {reviews.data.length === 0 && <li className="text-sm text-muted-foreground">You have not written any reviews yet.</li>}
        {reviews.data.map((r) => (
          <li key={r.id}>
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                  {r.productName}
                  <span className="flex items-center gap-2">
                    {r.status === "hidden" && <Badge variant="outline">Hidden by the shop</Badge>}
                    <span className="flex items-center gap-1 text-sm font-semibold"><Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />{r.rating}/5</span>
                  </span>
                </CardTitle>
                <p className="text-xs text-muted-foreground">{r.createdAt ? formatDate(r.createdAt) : ""}</p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="font-semibold">{r.title}</p>
                <p className="text-muted-foreground">{r.text}</p>
                <Button type="button" variant="ghost" size="sm" onClick={() => remove(r.productId)}>
                  <Trash2 className="size-4" /> Delete
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      <ReviewForm key={initialProduct} choices={choices} initialProductId={initialProduct} onSaved={reviews.reload} />
    </div>
  );
}
