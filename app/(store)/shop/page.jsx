import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BookOpen,
  Flame,
  Headphones,
  ShieldCheck,
  Sparkles,
  Search,
  Truck,
  BadgeCheck,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ShopClient } from "@/components/shop/shop-client";
import { Reveal } from "@/components/animations/reveal";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { Skeleton } from "@/components/ui/skeleton";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";

export const metadata = {
  title: "Shop",
  description:
    "Browse smartphones, tablets and accessories. Filter by brand, price, RAM, storage and condition.",
};

const POINTS = [
  {
    icon: ShieldCheck,
    title: "Warranty explained",
    text: "Warranty terms are shown on each product page, before you pay.",
  },
  {
    icon: BadgeCheck,
    title: "Live price and stock",
    text: "What you see is what is on the shelf right now.",
  },
  {
    icon: Truck,
    title: "Clear delivery options",
    text: "See your delivery choices at checkout, with no surprises.",
  },
  {
    icon: Headphones,
    title: "Support after the sale",
    text: "Questions and warranty requests stay one message away.",
  },
];

function ShopFallback() {
  return (
    <div
      className="container-page grid gap-8 py-10 lg:grid-cols-[17rem_1fr]"
      aria-busy="true"
    >
      <Skeleton className="hidden h-96 lg:block" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton
            key={i}
            className="h-80"
            style={{ animationDelay: `${i * 80}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

export default async function ShopPage() {
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  const help = [
    {
      icon: Search,
      title: "Phone finder",
      text: "Set a budget and priorities, get a ranked list.",
      href: to("/finder"),
    },
    {
      icon: Sparkles,
      title: "AI advisor",
      text: "Describe what you need in your own words.",
      href: to("/ai"),
    },
    {
      icon: Flame,
      title: "Hot deals",
      text: "Biggest savings first.",
      href: to("/deals"),
    },
    {
      icon: BookOpen,
      title: "Buying guides",
      text: "Read before you buy.",
      href: to("/blog"),
    },
  ];

  return (
    <>
      <PageHeader
        title="Shop"
        description="Genuine devices with warranty. Use the filters to narrow down your perfect match."
        crumbs={[{ label: "Shop" }]}
      />

      {/* Shortcuts: filter se pehle madad ke raaste */}
      <div className="container-page pt-8">
        <ul
          aria-label="Shopping shortcuts"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {help.map(({ icon: Icon, title, text, href }, i) => (
            <li key={title}>
              <Reveal delay={i * 0.05} y={12} className="h-full">
                <Tilt3D className="rounded-2xl" max={4}>
                  <Link
                    href={href}
                    className="group/s flex h-full items-start gap-3 rounded-2xl border bg-card p-4 outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover/s:-rotate-6 group-hover/s:scale-110"
                      style={{ transform: "translateZ(20px)" }}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 font-bold">
                        <span className="relative">
                          {title}
                          <span
                            aria-hidden
                            className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/s:scale-x-100"
                          />
                        </span>
                        <ArrowRight
                          className="size-4 text-primary transition-transform duration-300 group-hover/s:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="mt-0.5 block text-sm leading-5 text-muted-foreground">
                        {text}
                      </span>
                    </span>
                  </Link>
                </Tilt3D>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>

      <Suspense fallback={<ShopFallback />}>
        <ShopClient />
      </Suspense>

      {/* Shop ke neeche bharosa */}
      <div className="container-page pb-14">
        <Reveal y={18}>
          <section
            aria-labelledby="shop-why"
            className="rounded-3xl border bg-muted/30 p-6 sm:p-8"
          >
            <h2
              id="shop-why"
              className="text-xl font-extrabold tracking-tight sm:text-2xl"
            >
              Why buy from us
            </h2>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {POINTS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold">{title}</h3>
                    <p className="mt-0.5 text-sm leading-6 text-muted-foreground">
                      {text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
      </div>
    </>
  );
}
