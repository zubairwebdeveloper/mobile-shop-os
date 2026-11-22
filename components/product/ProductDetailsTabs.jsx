"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, ClipboardList, Info, PackageOpen, ShieldCheck, Star } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RatingStars } from "@/components/product/rating-stars";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

const PAGE = 5;
const PANEL = "animate-in fade-in-0 slide-in-from-bottom-2 duration-300";

function Empty({ icon: Icon, title, text, children }) {
  return (
    <div className="px-5 py-12 text-center">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-muted">
        <Icon className="size-7 text-muted-foreground/60" />
      </div>
      <h3 className="text-sm font-bold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}

// reviews: [{ authorName, rating, title, text, createdAt }] (sirf approved + verified buyers; server se)
function ReviewsPanel({ reviews }) {
  const [shown, setShown] = useState(PAGE);
  if (reviews.length === 0) {
    return (
      <Card className="border-dashed shadow-none">
        <CardContent className="p-0">
          <Empty icon={Star} title="No reviews yet" text="Customers can review this phone after their order is delivered.">
            <Link href="/account/reviews" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>Write a review</Link>
          </Empty>
        </CardContent>
      </Card>
    );
  }
  const avg = reviews.reduce((n, r) => n + r.rating, 0) / reviews.length;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => Math.round(r.rating) === s).length }));
  return (
    <div className="space-y-4">
      <Card className="py-0">
        <CardContent className="grid gap-5 p-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-8 sm:p-6">
          <div className="text-center sm:px-4">
            <p className="font-heading text-5xl font-extrabold tabular-nums">{avg.toFixed(1)}</p>
            <RatingStars rating={avg} className="mt-1 justify-center" size="size-4" />
            <p className="mt-1 text-xs text-muted-foreground">{reviews.length} {reviews.length === 1 ? "review" : "reviews"}</p>
          </div>
          <ul className="space-y-1.5" aria-label="Rating breakdown">
            {dist.map(({ s, n }) => (
              <li key={s} className="flex items-center gap-3 text-xs">
                <span className="w-12 shrink-0">{s} star{s > 1 ? "s" : ""}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(n / reviews.length) * 100}%` }} />
                </span>
                <span className="w-6 text-right text-muted-foreground tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <ul className="space-y-3">
        {reviews.slice(0, shown).map((r, i) => (
          <li key={i}>
            <Card className="py-0">
              <CardContent className="space-y-2 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <RatingStars rating={r.rating} size="size-4" />
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-accent"><BadgeCheck className="size-4" /> Verified buyer</span>
                </div>
                {r.title && <p className="font-semibold break-words">{r.title}</p>}
                {r.text && <p className="text-sm leading-relaxed break-words whitespace-pre-line text-muted-foreground">{r.text}</p>}
                <p className="text-xs text-muted-foreground">{r.authorName || "Customer"}{r.createdAt ? ` · ${formatDate(r.createdAt)}` : ""}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      {shown < reviews.length && (
        <div className="text-center">
          <Button type="button" variant="outline" onClick={() => setShown((n) => n + PAGE)}>
            Show more reviews ({reviews.length - shown} left)
          </Button>
        </div>
      )}
    </div>
  );
}

export function ProductDetailsTabs({ product, reviews = [] }) {
  const specs = product.specs && typeof product.specs === "object" && !Array.isArray(product.specs) ? Object.entries(product.specs) : [];
  const description = product.description || product.summary || "";
  const tabs = [
    { value: "specs", label: "Specifications", short: "Specs", icon: ClipboardList },
    { value: "about", label: "About", short: "About", icon: Info },
    { value: "reviews", label: "Reviews", short: "Reviews", count: reviews.length, icon: Star },
  ];

  return (
    <section id="product-details" aria-label="Product details" className="mt-12 scroll-mt-24 sm:mt-16">
      <Tabs defaultValue={specs.length > 0 ? "specs" : "about"}>
        <TabsList className="flex h-auto w-full gap-1 overflow-x-auto rounded-2xl border bg-card p-1.5 shadow-sm [scrollbar-width:none] sm:w-fit [&::-webkit-scrollbar]:hidden">
          {tabs.map(({ value, label, short, count, icon: Icon }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="group min-h-11 flex-1 shrink-0 gap-2 rounded-xl px-3 text-[13px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:flex-none sm:px-6 sm:text-sm"
            >
              <Icon className="hidden size-4 shrink-0 sm:block" />
              <span className="sm:hidden">{short}</span>
              <span className="hidden sm:inline">{label}</span>
              {count !== undefined && (
                <span className="rounded-full bg-foreground/10 px-1.5 text-[11px] leading-5 tabular-nums group-data-[state=active]:bg-white/20">{count}</span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="specs">
          <div className={PANEL}>
            <Card className="overflow-hidden py-0">
              <CardContent className="p-0">
                {specs.length > 0 ? (
                  <dl className="divide-y">
                    {specs.map(([k, v]) => (
                      <div key={k} className="grid gap-0.5 px-4 py-3.5 sm:grid-cols-[minmax(10rem,35%)_1fr] sm:gap-6 sm:px-6">
                        <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:text-sm sm:tracking-normal sm:normal-case">{k}</dt>
                        <dd className="text-sm font-medium break-words">{String(v ?? "")}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <Empty icon={PackageOpen} title="No specifications yet" text="The shop has not added specifications for this product." />
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="about">
          <div className={PANEL}>
            <Card className="py-0">
              <CardContent className="space-y-5 p-5 sm:p-6">
                {description ? <p className="leading-7 break-words whitespace-pre-line text-muted-foreground sm:leading-8">{description}</p> : <p className="text-muted-foreground">No description has been added yet.</p>}
                {Array.isArray(product.highlights) && product.highlights.length > 0 && (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {product.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2 text-sm"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-accent" /> {h}</li>
                    ))}
                  </ul>
                )}
                {product.warranty && (
                  <p className="flex items-center gap-2 rounded-xl bg-muted/60 p-3 text-sm"><ShieldCheck className="size-4 text-accent" /> {product.warranty}</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="reviews">
          <div className={PANEL}>
            <ReviewsPanel reviews={reviews} />
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
