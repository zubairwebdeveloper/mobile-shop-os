import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  Boxes,
  Flame,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DealsList } from "@/components/deals/deals-list";
import { PriceTag } from "@/components/product/price-tag";
import { Reveal } from "@/components/animations/reveal";
import { CountUp } from "@/components/animations/count-up";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { buttonVariants } from "@/components/ui/button";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";
import { selectDeals } from "@/services/catalog";
import { getCatalogProducts } from "@/services/server/catalog";

export const metadata = {
  title: "Deals",
  description: "Discounted smartphones and accessories with full warranty.",
};

const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function DealsPage() {
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  const deals = selectDeals(await getCatalogProducts()) ?? [];

  // Sirf asli numbers: compareAtPrice aur price ke farq se.
  const real = deals.filter((p) => p.compareAtPrice > p.price);
  const best = real.reduce(
    (m, p) => Math.max(m, Math.round((1 - p.price / p.compareAtPrice) * 100)),
    0,
  );
  const biggest = real.reduce(
    (m, p) => Math.max(m, p.compareAtPrice - p.price),
    0,
  );
  const stats = [
    {
      icon: Boxes,
      label: "Deals live",
      node: <CountUp value={deals.length} />,
    },
    best > 0 && {
      icon: BadgePercent,
      label: "Best discount",
      node: (
        <>
          <CountUp value={best} />%
        </>
      ),
    },
    biggest > 0 && {
      icon: Tag,
      label: "Biggest saving",
      node: <PriceTag price={biggest} size="sm" />,
    },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title="Hot deals"
        description="Biggest savings first. Prices and stock are updated live from our catalog."
        crumbs={[{ label: "Deals" }]}
      />
      <div className="container-page space-y-12 py-10">
        {deals.length === 0 ? (
          <Reveal>
            <div className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border border-dashed bg-card p-8 text-center">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/10 blur-3xl"
              />
              <span className="relative mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <Flame className="size-5" aria-hidden="true" />
              </span>
              <p className="relative font-semibold">No deals right now</p>
              <p className="relative mt-1 text-sm text-muted-foreground">
                New offers appear here as soon as prices drop. Meanwhile, see
                everything in stock.
              </p>
              <Link
                href={to("/shop")}
                className={cn(
                  buttonVariants({ className: "relative mt-5" }),
                  sweep,
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  Browse the shop{" "}
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
            </div>
          </Reveal>
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-3">
              {stats.map(({ icon: Icon, label, node }, i) => (
                <Reveal key={label} delay={i * 0.06} y={14} className="h-full">
                  <Tilt3D className="rounded-2xl" max={5}>
                    <div className="relative flex h-full items-center gap-4 overflow-hidden rounded-2xl border bg-gradient-to-br from-accent/10 via-card to-card p-4">
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -right-6 -top-6 size-20 rounded-full bg-accent/15 blur-2xl"
                      />
                      <span
                        className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent"
                        style={{ transform: "translateZ(22px)" }}
                      >
                        <Icon className="size-5" />
                      </span>
                      <div className="relative">
                        <dd className="flex items-baseline font-heading text-2xl font-extrabold tabular-nums">
                          {node}
                        </dd>
                        <dt className="text-xs text-muted-foreground">
                          {label}
                        </dt>
                      </div>
                    </div>
                  </Tilt3D>
                </Reveal>
              ))}
            </dl>

            <DealsList products={deals} />

            <Reveal y={18}>
              <section
                aria-labelledby="deals-why"
                className="grid gap-4 rounded-3xl border bg-muted/30 p-6 sm:grid-cols-3 sm:p-8"
              >
                <h2
                  id="deals-why"
                  className="text-xl font-extrabold tracking-tight sm:col-span-3"
                >
                  Shopping deals with confidence
                </h2>
                {[
                  {
                    icon: ShieldCheck,
                    title: "Warranty still applies",
                    text: "Warranty terms are shown on each product page, before you pay.",
                  },
                  {
                    icon: Tag,
                    title: "Real before and after prices",
                    text: "Every discount shown is the original price against today's price.",
                  },
                  {
                    icon: Flame,
                    title: "Stock moves fast",
                    text: "Low-stock items show how many are left, so you can decide in time.",
                  },
                ].map(({ icon: Icon, title, text }) => (
                  <div key={title} className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold">{title}</h3>
                      <p className="mt-0.5 text-sm leading-6 text-muted-foreground">
                        {text}
                      </p>
                    </div>
                  </div>
                ))}
                <div className="mt-2 flex flex-wrap gap-3 sm:col-span-3">
                  <Link
                    href={to("/shop")}
                    className={cn(buttonVariants(), sweep)}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                    />
                    <span className="relative flex items-center gap-2">
                      <ShoppingBag className="size-4" aria-hidden="true" /> All
                      products{" "}
                      <ArrowRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                    </span>
                  </Link>
                  <Link
                    href={to("/ai")}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "group/ai",
                    )}
                  >
                    <Sparkles className="size-4" aria-hidden="true" />
                    <span className="relative">
                      Ask the AI advisor
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/ai:scale-x-100"
                      />
                    </span>
                  </Link>
                </div>
              </section>
            </Reveal>
          </>
        )}
      </div>
    </>
  );
}
