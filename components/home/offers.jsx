import Link from "next/link";
import { ArrowRight, Percent, RefreshCcw } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { discountPercent } from "@/lib/utils/format";
import { SectionHeading } from "@/components/shared/section-heading";

// Sirf asli data: discount % shop ke apne compareAtPrice se, refurbished card tab jab refurbished products hon.
export function Offers({ products = [] }) {
  const live = products.filter((p) => p.status !== "draft" && p.status !== "archived");
  const discounted = live.filter((p) => discountPercent(p.basePrice, p.compareAtPrice) > 0);
  const best = Math.max(0, ...discounted.map((p) => discountPercent(p.basePrice, p.compareAtPrice)));
  const refurb = live.filter((p) => p.condition === "Refurbished" || p.condition === "Used").length;
  if (discounted.length === 0 && refurb === 0) return null;

  return (
    <section id="deals" className="container-page mt-16 scroll-mt-24 sm:mt-20" aria-labelledby="offers-heading">
      <Reveal>
        <SectionHeading id="offers-heading" eyebrow="Offers" title="Deals worth a look" />
      </Reveal>
      <div className={cn("grid gap-5", discounted.length > 0 && refurb > 0 && "lg:grid-cols-2")}>
        {discounted.length > 0 && (
          <Reveal>
            <div className="relative h-full overflow-hidden rounded-3xl bg-brand-dark p-8 text-white sm:p-10">
              <div aria-hidden="true" className="absolute -top-20 -right-20 size-72 rounded-full bg-primary/40 blur-[80px]" />
              <div className="relative">
                <Badge variant="mint" className="bg-white/10 text-accent">
                  <Percent /> Limited time
                </Badge>
                <h3 className="mt-5 text-3xl font-extrabold sm:text-4xl">Save up to {best}% on selected products</h3>
                <p className="mt-3 max-w-md text-white/70">
                  {discounted.length} {discounted.length === 1 ? "product is" : "products are"} on offer right now.
                </p>
                <Link href="/deals" className={cn(buttonVariants({ variant: "mint", size: "lg" }), "mt-7")}>
                  See all deals <ArrowRight />
                </Link>
              </div>
            </div>
          </Reveal>
        )}
        {refurb > 0 && (
          <Reveal delay={0.1}>
            <div className="relative h-full overflow-hidden rounded-3xl border bg-card p-8 sm:p-10">
              <div aria-hidden="true" className="absolute -right-16 -bottom-16 size-64 rounded-full bg-accent/20 blur-[70px]" />
              <div className="relative">
                <Badge variant="secondary">
                  <RefreshCcw /> Pre-owned
                </Badge>
                <h3 className="mt-5 text-3xl font-extrabold sm:text-4xl">Used and refurbished phones</h3>
                <p className="mt-3 max-w-md text-muted-foreground">
                  {refurb} {refurb === 1 ? "device" : "devices"} at a friendlier price. Check each listing for its condition and warranty.
                </p>
                <Link href="/shop" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "mt-7")}>
                  Browse the shop <ArrowRight />
                </Link>
              </div>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
