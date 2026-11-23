"use client";

import { useState } from "react";
import Link from "next/link";

import {
  BadgeCheck,
  ClipboardList,
  Info,
  PackageOpen,
  ShieldCheck,
  Star,
  MessageSquare,
  ChevronDown,
} from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RatingStars } from "@/components/product/rating-stars";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

const PAGE = 5;

const PANEL = "w-full animate-in fade-in-0 slide-in-from-bottom-2 duration-300";

function Empty({ icon: Icon, title, text, children }) {
  return (
    <div className="px-5 py-12 text-center sm:py-16">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-muted">
        <Icon className="size-7 text-muted-foreground/60" />
      </div>

      <h3 className="text-sm font-bold">{title}</h3>

      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
        {text}
      </p>

      {children}
    </div>
  );
}

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>

      <div className="min-w-0">
        <h3 className="text-base font-bold tracking-tight">{title}</h3>

        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   RATING BREAKDOWN
========================================================= */

function RatingBreakdown({ reviews, average }) {
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter(
      (review) => Math.round(Number(review.rating)) === star,
    ).length,
  }));

  return (
    <Card className="overflow-hidden py-0">
      <CardContent className="grid gap-5 p-4 sm:grid-cols-[180px_1fr] sm:items-center sm:p-6">
        <div className="flex flex-col items-center justify-center rounded-2xl bg-muted/40 p-5 text-center">
          <p className="font-heading text-5xl font-extrabold tabular-nums tracking-tight">
            {average.toFixed(1)}
          </p>

          <RatingStars
            rating={average}
            className="mt-2 justify-center"
            size="size-4"
          />

          <p className="mt-2 text-xs text-muted-foreground">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </p>
        </div>

        <div className="space-y-2.5" aria-label="Rating breakdown">
          {distribution.map(({ star, count }) => {
            const percentage = (count / reviews.length) * 100;

            return (
              <div
                key={star}
                className="grid grid-cols-[42px_minmax(0,1fr)_28px] items-center gap-2.5"
              >
                <span className="text-xs font-medium text-muted-foreground">
                  {star} star
                </span>

                <div
                  className="h-2.5 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuenow={percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <span className="text-right text-xs tabular-nums text-muted-foreground">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   REVIEWS
========================================================= */

function ReviewsPanel({ reviews = [] }) {
  const [shown, setShown] = useState(PAGE);

  if (!reviews.length) {
    return (
      <Card className="border-dashed shadow-none py-0">
        <CardContent className="p-0">
          <Empty
            icon={MessageSquare}
            title="No reviews yet"
            text="Be the first to share your experience with this product."
          >
            <Link
              href="/account/reviews"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "mt-5 rounded-xl",
              )}
            >
              Write a review
            </Link>
          </Empty>
        </CardContent>
      </Card>
    );
  }

  const average =
    reviews.reduce((total, review) => total + Number(review.rating || 0), 0) /
    reviews.length;

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Rating overview */}
      <RatingBreakdown reviews={reviews} average={average} />

      {/* Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold tracking-tight">Customer reviews</h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Honest feedback from verified purchases
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
          <BadgeCheck className="size-4" />
          Verified reviews
        </span>
      </div>

      {/* Review cards */}
      <div className="flex w-full flex-col gap-3">
        {reviews.slice(0, shown).map((review, index) => (
          <Card
            key={review.id || index}
            className="w-full py-0 transition-colors hover:bg-muted/20"
          >
            <CardContent className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <RatingStars rating={review.rating} size="size-4" />

                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  <BadgeCheck className="size-3.5" />
                  Verified buyer
                </span>
              </div>

              {review.title && (
                <h4 className="break-words text-sm font-bold sm:text-base">
                  {review.title}
                </h4>
              )}

              {review.text && (
                <p className="whitespace-pre-line break-words text-sm leading-7 text-muted-foreground">
                  {review.text}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <span className="text-xs font-semibold">
                  {review.authorName || "Customer"}
                </span>

                {review.createdAt && (
                  <span className="text-xs text-muted-foreground">
                    {formatDate(review.createdAt)}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Load more */}
      {shown < reviews.length && (
        <div className="flex w-full justify-center pt-2">
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2 sm:w-auto"
            onClick={() => setShown((current) => current + PAGE)}
          >
            <ChevronDown className="size-4" />
            Show more reviews ({reviews.length - shown} remaining)
          </Button>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SPECIFICATIONS
========================================================= */

function SpecsPanel({ specs }) {
  if (!specs.length) {
    return (
      <Card className="w-full py-0">
        <CardContent className="p-0">
          <Empty
            icon={PackageOpen}
            title="Specifications coming soon"
            text="Product specifications haven't been added yet."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full overflow-hidden py-0">
      <CardContent className="p-0">
        {/* Header */}
        <div className="border-b bg-muted/30 px-4 py-4 sm:px-6">
          <SectionHeading
            icon={ClipboardList}
            title="Technical specifications"
            description={`${specs.length} product details`}
          />
        </div>

        {/* Specifications list */}
        <dl className="w-full divide-y">
          {specs.map(([key, value], index) => (
            <div
              key={key}
              className={cn(
                "grid w-full gap-1.5 px-4 py-4 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-6 sm:px-6",
                index % 2 === 1 && "bg-muted/20",
              )}
            >
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:text-sm sm:normal-case sm:tracking-normal">
                {key}
              </dt>

              <dd className="min-w-0 break-words text-sm font-medium leading-6">
                {String(value ?? "—")}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   ABOUT PRODUCT
========================================================= */

function AboutPanel({ product, description }) {
  const highlights = Array.isArray(product.highlights)
    ? product.highlights
    : [];

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Product description */}
      <Card className="w-full py-0">
        <CardContent className="space-y-4 p-4 sm:p-6">
          <SectionHeading
            icon={Info}
            title="About this product"
            description="Everything you need to know"
          />

          {description ? (
            <p className="whitespace-pre-line break-words text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              {description}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              No description has been added yet.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Highlights */}
      {highlights.length > 0 && (
        <Card className="w-full py-0">
          <CardContent className="space-y-4 p-4 sm:p-6">
            <SectionHeading
              icon={BadgeCheck}
              title="Product highlights"
              description="Key features at a glance"
            />

            <ul className="grid gap-3 sm:grid-cols-2">
              {highlights.map((highlight, index) => (
                <li
                  key={`${highlight}-${index}`}
                  className="flex items-start gap-3 rounded-xl border bg-muted/20 p-3 text-sm leading-6"
                >
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="break-words">{highlight}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Warranty */}
      {product.warranty && (
        <Card className="w-full py-0">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-start gap-3 rounded-xl border border-primary/10 bg-primary/5 p-4">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

              <div className="min-w-0">
                <p className="text-sm font-bold">Warranty & protection</p>

                <p className="mt-1 break-words text-sm leading-6 text-muted-foreground">
                  {product.warranty}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* =========================================================
   MAIN PRODUCT DETAILS TABS
========================================================= */

export function ProductDetailsTabs({ product, reviews = [] }) {
  const specs =
    product.specs &&
    typeof product.specs === "object" &&
    !Array.isArray(product.specs)
      ? Object.entries(product.specs)
      : [];

  const description = product.description || product.summary || "";

  const tabs = [
    {
      value: "specs",
      label: "Specifications",
      short: "Specs",
      icon: ClipboardList,
    },
    {
      value: "about",
      label: "About",
      short: "About",
      icon: Info,
    },
    {
      value: "reviews",
      label: "Reviews",
      short: "Reviews",
      count: reviews.length,
      icon: Star,
    },
  ];

  return (
    <section
      id="product-details"
      aria-label="Product details"
      className="mt-10 w-full scroll-mt-24 sm:mt-14"
    >
      {/* IMPORTANT: FLEX-COL FOR VERTICAL LAYOUT */}
      <Tabs
        defaultValue={specs.length > 0 ? "specs" : "about"}
        className="flex w-full flex-col items-stretch gap-0"
      >
        {/* ================= TOP TABS ================= */}
        <TabsList className="flex h-auto w-full items-center justify-start gap-1 overflow-x-auto rounded-2xl border bg-card p-1.5 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-fit">
          {tabs.map(({ value, label, short, count, icon: Icon }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="group flex min-h-11 flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-3 text-xs sm:flex-none sm:px-5 sm:text-sm"
            >
              <Icon className="size-4 shrink-0" />

              <span className="whitespace-nowrap sm:hidden">{short}</span>
              <span className="hidden whitespace-nowrap sm:inline">
                {label}
              </span>

              {count !== undefined && (
                <span className="rounded-full bg-foreground/10 px-1.5 text-[10px] leading-5 tabular-nums group-data-[state=active]:bg-background/20 sm:text-xs">
                  {count}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ================= CONTENT BELOW TABS ================= */}
        <div className="mt-4 block w-full min-w-0">
          <TabsContent
            value="specs"
            className="m-0 block w-full space-y-0 outline-none"
          >
            <div className={PANEL}>
              <SpecsPanel specs={specs} />
            </div>
          </TabsContent>

          <TabsContent
            value="about"
            className="m-0 block w-full space-y-0 outline-none"
          >
            <div className={PANEL}>
              <AboutPanel product={product} description={description} />
            </div>
          </TabsContent>

          <TabsContent
            value="reviews"
            className="m-0 block w-full space-y-0 outline-none"
          >
            <div className={PANEL}>
              <ReviewsPanel reviews={reviews} />
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </section>
  );
}
