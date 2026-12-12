import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  MessageCircleQuestion,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { FinderClient } from "@/components/finder/finder-client";
import { Reveal } from "@/components/animations/reveal";
import { buttonVariants } from "@/components/ui/button";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Smart Phone Finder",
  description:
    "Tell us your budget and priorities, and we rank the best phones for you.",
};

const STEPS = [
  {
    title: "Set your budget",
    text: "Pick a range or a preset. The finder only looks at phones inside it.",
  },
  {
    title: "Choose what matters",
    text: "Camera, battery, performance or value. Turn up the ones you care about.",
  },
  {
    title: "See your ranked list",
    text: "Phones are scored against your choices, best match first, with the reason.",
  },
];

const TIPS = [
  "Start with a preset, then adjust the budget to taste.",
  "Pick two or three priorities. Everything on top gets no focus.",
  "Compare the top two matches on their product pages.",
  "Prices and stock on the results are live from this shop.",
];

const FAQ = [
  {
    q: "How are phones ranked?",
    a: "Each phone gets a score for the priorities you choose. The ones that fit your budget and score highest appear first.",
  },
  {
    q: "Why do I see fewer phones than in the shop?",
    a: "The finder only lists phones inside your budget, so a tighter budget shows a shorter list.",
  },
  {
    q: "Can I just ask in my own words instead?",
    a: "Yes. The AI advisor understands plain sentences like “a phone with a great camera under my budget”.",
  },
];

const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function FinderPage() {
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);

  return (
    <>
      <PageHeader
        title="Smart Phone Finder"
        description="Set your budget, choose what matters most and get instant recommendations."
        crumbs={[{ label: "Phone Finder" }]}
      />
      <div className="container-page space-y-14 py-10">
        <FinderClient />

        {/* Kaise chalta hai: sach mein sequence */}
        <section
          aria-labelledby="finder-steps"
          className="rounded-3xl border bg-muted/30 p-6 sm:p-8"
        >
          <Reveal>
            <h2
              id="finder-steps"
              className="text-2xl font-extrabold tracking-tight"
            >
              How the finder works
            </h2>
          </Reveal>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">
            {STEPS.map(({ title, text }, i) => (
              <li key={title}>
                <Reveal delay={i * 0.08} y={18}>
                  <div className="relative">
                    <span className="grid size-10 place-items-center rounded-full bg-primary font-heading text-lg font-extrabold text-primary-foreground shadow-md">
                      {i + 1}
                    </span>
                    {i < STEPS.length - 1 && (
                      <span
                        aria-hidden
                        className="absolute left-12 right-0 top-5 hidden h-px bg-gradient-to-r from-primary/40 to-transparent md:block"
                      />
                    )}
                    <h3 className="mt-3 font-bold">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {text}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* Tips */}
        <section
          aria-labelledby="finder-tips"
          className="grid items-center gap-6 lg:grid-cols-[1fr_1.3fr]"
        >
          <Reveal>
            <h2
              id="finder-tips"
              className="text-2xl font-extrabold tracking-tight"
            >
              Get better matches
            </h2>
            <p className="mt-2 max-w-md text-muted-foreground">
              A few habits that make the results sharper.
            </p>
          </Reveal>
          <ul className="grid gap-3 sm:grid-cols-2">
            {TIPS.map((t, i) => (
              <li key={t}>
                <Reveal delay={i * 0.06} y={14} className="h-full">
                  <div className="flex h-full items-start gap-3 rounded-xl border bg-card p-4 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5">
                    <BadgeCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                    {t}
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* FAQ: native details */}
        <section aria-labelledby="finder-faq">
          <Reveal>
            <h2
              id="finder-faq"
              className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"
            >
              <MessageCircleQuestion
                className="size-6 text-primary"
                aria-hidden="true"
              />{" "}
              Good to know
            </h2>
          </Reveal>
          <div className="mt-6 grid gap-3 lg:grid-cols-3">
            {FAQ.map(({ q, a }, i) => (
              <Reveal key={q} delay={i * 0.06} y={14}>
                <details className="group rounded-xl border bg-card p-4 transition-colors open:border-primary/40 open:bg-primary/5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                    {q}
                    <ChevronDown
                      aria-hidden
                      className="size-4 shrink-0 transition-transform duration-300 group-open:rotate-180"
                    />
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {a}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </section>

        <Reveal y={20}>
          <section
            aria-labelledby="finder-cta"
            className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/15 blur-3xl"
            />
            <h2
              id="finder-cta"
              className="relative text-2xl font-extrabold tracking-tight"
            >
              Prefer another way?
            </h2>
            <p className="relative mt-1 text-muted-foreground">
              Ask the AI advisor in your own words, or browse every phone in
              stock.
            </p>
            <div className="relative mt-5 flex flex-wrap gap-3">
              <Link
                href={to("/ai")}
                className={cn(buttonVariants({ size: "lg" }), sweep)}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  <Sparkles className="size-4" aria-hidden="true" /> Ask the AI
                  advisor{" "}
                  <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
              <Link
                href={to("/shop")}
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "group/sh",
                )}
              >
                <ShoppingBag className="size-4" aria-hidden="true" />
                <span className="relative">
                  Browse the shop
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/sh:scale-x-100"
                  />
                </span>
              </Link>
            </div>
          </section>
        </Reveal>
      </div>
    </>
  );
}
