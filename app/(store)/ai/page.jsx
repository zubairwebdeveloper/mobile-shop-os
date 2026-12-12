import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  GitCompareArrows,
  MessageCircleQuestion,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import { AiHub } from "@/components/ai/ai-hub";
import { Reveal } from "@/components/animations/reveal";
import { PageHeader } from "@/components/shared/page-header";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { buttonVariants } from "@/components/ui/button";
import { isAiConfigured } from "@/lib/ai/config";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "AI Phone Advisor",
  description:
    "Smart search, budget advice and phone comparison powered by AI, using our real catalog.",
};

const CAN_DO = [
  {
    icon: Search,
    title: "Smart search",
    text: "Describe what you want in your own words, like “a phone with a great camera and long battery”.",
  },
  {
    icon: Wallet,
    title: "Budget advice",
    text: "Tell it how much you can spend and it suggests the best options in that range.",
  },
  {
    icon: GitCompareArrows,
    title: "Phone comparison",
    text: "Put two phones side by side and see what actually differs between them.",
  },
  {
    icon: ShieldCheck,
    title: "Real catalog only",
    text: "Answers come from this shop's products. Prices and stock are always the live ones.",
  },
];

const STEPS = [
  {
    title: "Tell it what you need",
    text: "Budget, brand, camera, battery or gaming. Short or detailed, both work.",
  },
  {
    title: "Get matching phones",
    text: "AI picks from this shop's catalog and explains why each one fits.",
  },
  {
    title: "Open it and decide",
    text: "Tap a phone to see full details, then add it to your cart when ready.",
  },
];

const TIPS = [
  "Mention your budget so the answer stays realistic.",
  "Say what you use the phone for most: photos, games, calls.",
  "Ask to compare two models you are already considering.",
  "Treat it as advice. Check the product page for final specs.",
];

const FAQ = [
  {
    q: "Does the AI know what is in stock?",
    a: "It works from this shop's own catalog, and prices and stock shown are the live ones.",
  },
  {
    q: "Will it push the most expensive phone?",
    a: "No. It is asked to match your need and budget, not to sell the priciest model.",
  },
  {
    q: "Can I trust the answer completely?",
    a: "Use it as a smart starting point. Always confirm details on the product page, or ask the shop.",
  },
  {
    q: "What if I would rather talk to a person?",
    a: "Use the contact page or visit the shop. We are happy to help.",
  },
];

const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function AiPage() {
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  const on = isAiConfigured();

  return (
    <>
      <PageHeader
        title="AI phone advisor"
        description="Describe what you need. AI picks from our real catalog; prices and stock are always the live ones."
        crumbs={[{ label: "AI advisor" }]}
      />
      <div className="container-page space-y-14 py-10">
        {on ? (
          <AiHub />
        ) : (
          <Reveal>
            <div
              role="status"
              className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border border-dashed bg-card p-8 text-center"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/10 blur-3xl"
              />
              <span className="relative mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <Sparkles
                  className="size-5 motion-safe:animate-pulse"
                  aria-hidden="true"
                />
              </span>
              <p className="relative font-semibold">
                The AI advisor is not switched on yet
              </p>
              <p className="relative mt-1 text-sm text-muted-foreground">
                Browse the shop or use the phone finder in the meantime.
              </p>
              <div className="relative mt-5 flex flex-wrap justify-center gap-2">
                <Link
                  href={to("/shop")}
                  className={cn(buttonVariants(), sweep)}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                  />
                  <span className="relative flex items-center gap-2">
                    <ShoppingBag className="size-4" aria-hidden="true" /> Browse
                    the shop
                  </span>
                </Link>
                <Link
                  href={to("/finder")}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "group/fd",
                  )}
                >
                  <Search className="size-4" aria-hidden="true" />
                  <span className="relative">
                    Phone finder
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/fd:scale-x-100"
                    />
                  </span>
                </Link>
              </div>
            </div>
          </Reveal>
        )}

        {/* Kya kar sakta hai */}
        <section aria-labelledby="ai-can-heading">
          <Reveal>
            <h2
              id="ai-can-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              What the advisor can do
            </h2>
            <p className="mt-1 text-muted-foreground">
              Four ways it makes choosing a phone easier.
            </p>
          </Reveal>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAN_DO.map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <Reveal delay={i * 0.06} y={18} className="h-full">
                  <Tilt3D className="rounded-2xl" max={5}>
                    <div className="group h-full rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40">
                      <span
                        className="mb-3 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                        style={{ transform: "translateZ(22px)" }}
                      >
                        <Icon className="size-5" />
                      </span>
                      <h3 className="font-bold">{title}</h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {text}
                      </p>
                    </div>
                  </Tilt3D>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* Kaise chalta hai: sach mein sequence */}
        <section
          aria-labelledby="ai-steps-heading"
          className="rounded-3xl border bg-muted/30 p-6 sm:p-8"
        >
          <Reveal>
            <h2
              id="ai-steps-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              How it works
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
          aria-labelledby="ai-tips-heading"
          className="grid items-center gap-6 lg:grid-cols-[1fr_1.3fr]"
        >
          <Reveal>
            <h2
              id="ai-tips-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              Get better answers
            </h2>
            <p className="mt-2 max-w-md text-muted-foreground">
              A few habits that make the advice sharper.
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

        {/* FAQ */}
        <section aria-labelledby="ai-faq-heading">
          <Reveal>
            <h2
              id="ai-faq-heading"
              className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"
            >
              <MessageCircleQuestion className="size-6 text-primary" /> Good to
              know
            </h2>
          </Reveal>
          <div className="mt-6 grid gap-3 lg:grid-cols-2">
            {FAQ.map(({ q, a }, i) => (
              <Reveal key={q} delay={(i % 2) * 0.06} y={14}>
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

        {/* Dusre raaste */}
        <Reveal y={20}>
          <section
            aria-labelledby="ai-alt-heading"
            className="relative overflow-hidden rounded-3xl border bg-card p-6 sm:p-8"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl"
            />
            <h2
              id="ai-alt-heading"
              className="relative text-2xl font-extrabold tracking-tight"
            >
              Prefer to look around yourself?
            </h2>
            <p className="relative mt-1 text-muted-foreground">
              Browse every phone, or filter by budget and brand with the phone
              finder.
            </p>
            <div className="relative mt-5 flex flex-wrap gap-3">
              <Link
                href={to("/shop")}
                className={cn(buttonVariants({ size: "lg" }), sweep)}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  Browse the shop{" "}
                  <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
              <Link
                href={to("/finder")}
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "group/fd",
                )}
              >
                <span className="relative">
                  Phone finder
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/fd:scale-x-100"
                  />
                </span>
                <ArrowRight className="transition-transform duration-300 group-hover/fd:translate-x-1" />
              </Link>
            </div>
          </section>
        </Reveal>
      </div>
    </>
  );
}
