import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Handshake,
  Headphones,
  Mail,
  MapPin,
  MessageCircleQuestion,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Target,
  Eye,
  ChevronDown,
  Smartphone,
  Cable,
  Wrench,
} from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { CountUp } from "@/components/animations/count-up";
import { PageHeader } from "@/components/shared/page-header";
import { Tilt3D } from "@/components/saas/tilt-3d";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { withBase } from "@/lib/tenant/path-mode";
import { currentSite } from "@/lib/tenant/current-site";
import { getCatalogProducts } from "@/services/server/catalog";
import { getBrandList } from "@/services/server/brands";

export const metadata = {
  title: "About",
  description: "The story and values behind our shop.",
};

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Genuine, always",
    text: "Every device is verified and sold with clear warranty terms.",
  },
  {
    icon: Handshake,
    title: "Honest advice",
    text: "We recommend what fits your needs and budget, not what earns more.",
  },
  {
    icon: Store,
    title: "Local roots, modern shop",
    text: "A trusted neighborhood mobile shop with a premium digital experience.",
  },
  {
    icon: Sparkles,
    title: "Technology that helps",
    text: "Smart tools like phone finder and AI guidance make choosing easier.",
  },
];

const OFFER = [
  {
    icon: Smartphone,
    title: "Smartphones",
    text: "New phones from the brands people actually ask for, with specs listed plainly so you can compare.",
  },
  {
    icon: Cable,
    title: "Accessories",
    text: "Chargers, cables, earbuds, power banks and cases that suit the phone you are buying.",
  },
  {
    icon: Wrench,
    title: "After-sales support",
    text: "Warranty questions and repairs are handled by the same people who sold you the phone.",
  },
  {
    icon: Headphones,
    title: "Advice before you pay",
    text: "Ask us, or use the AI assistant, if you are unsure which phone fits your budget.",
  },
];

const STEPS = [
  {
    title: "Tell us what you need",
    text: "Budget, camera, battery or brand. Use the phone finder or just walk in and ask.",
  },
  {
    title: "Compare with clear details",
    text: "Prices, specs and stock are shown openly, so there are no surprises at the counter.",
  },
  {
    title: "Buy online or in store",
    text: "Order from your phone, or visit the shop and pick it up. Your choice.",
  },
  {
    title: "We stay in touch",
    text: "Warranty, questions and support stay one message away, long after the sale.",
  },
];

const PROMISES = [
  "Warranty terms explained before you pay",
  "Prices and stock shown as they really are",
  "A real shop you can visit",
  "Support from the people who sold it",
];

const FAQ = [
  {
    q: "Are the phones genuine?",
    a: "Yes. Every device is checked before it is listed, and the warranty terms are shown on the product page.",
  },
  {
    q: "Can I visit the shop before buying?",
    a: "Of course. Find the address below, and you can call or message us first to check that a model is in stock.",
  },
  {
    q: "How do I choose the right phone?",
    a: "Try the phone finder or the AI assistant. Tell it your budget and what matters to you, and it narrows the list.",
  },
  {
    q: "What if something goes wrong after I buy?",
    a: "Contact us with your order details. Warranty and support requests are handled from your account or through the contact page.",
  },
];

// Underline + sliding arrow (sirf CSS).
const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function AboutPage() {
  const SITE = await currentSite();
  // Sirf asli numbers: is shop ke products aur brands.
  const [products, brands] = await Promise.all([
    getCatalogProducts(),
    getBrandList(),
  ]);
  const productCount = Array.isArray(products) ? products.length : 0;
  const brandCount = Array.isArray(brands) ? brands.length : 0;
  const c = SITE.contact ?? {};
  const contactRows = [
    c.phone && {
      icon: Phone,
      label: "Call",
      text: c.phone,
      href: `tel:${String(c.phone).replace(/[^\d+]/g, "")}`,
    },
    c.email && {
      icon: Mail,
      label: "Email",
      text: c.email,
      href: `mailto:${c.email}`,
    },
    c.address && { icon: MapPin, label: "Visit", text: c.address },
  ].filter(Boolean);
  const stats = [
    ["Products in store", productCount],
    ["Brands", brandCount],
  ].filter(([, v]) => v > 0);
  const to = (p) => withBase(SITE.base, p);

  return (
    <>
      <PageHeader
        title={`About ${SITE.shortName}`}
        description={SITE.tagline}
        crumbs={[{ label: "About" }]}
      />
      <div className="container-page space-y-16 py-12">
        {/* Intro + stats */}
        <section className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <p className="text-sm font-semibold text-primary">Our story</p>
            <h2 className="mt-2 font-heading text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Buying a phone should feel simple and safe.
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {SITE.name} was built to make buying a smartphone simple and
              trustworthy. We combine a hands-on retail shop with modern
              technology so you can compare, choose and buy with confidence, and
              get support long after the sale.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={to("/shop")}
                className={cn(buttonVariants({ size: "lg" }), sweep)}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  <ShoppingBag className="size-4" /> Browse the shop{" "}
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
                <Search className="size-4" />
                <span className="relative">
                  Find my phone
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/fd:scale-x-100"
                  />
                </span>
              </Link>
            </div>
          </Reveal>

          {stats.length > 0 && (
            <Reveal delay={0.08} y={16}>
              <dl className="grid grid-cols-2 gap-3">
                {stats.map(([k, v]) => (
                  <Tilt3D key={k} className="rounded-2xl" max={6}>
                    <div className="relative h-full overflow-hidden rounded-2xl border bg-card p-5">
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-primary/10 blur-2xl"
                      />
                      <dd className="relative font-heading text-4xl font-extrabold tabular-nums">
                        <CountUp value={v} />
                      </dd>
                      <dt className="relative mt-1 text-sm text-muted-foreground">
                        {k}
                      </dt>
                    </div>
                  </Tilt3D>
                ))}
              </dl>
            </Reveal>
          )}
        </section>

        {/* Mission + vision */}
        <section
          aria-label="Mission and vision"
          className="grid gap-5 md:grid-cols-2"
        >
          {[
            {
              icon: Target,
              title: "Our mission",
              text: "Help every customer leave with a phone that suits their needs and budget, and with the confidence that someone stands behind it.",
            },
            {
              icon: Eye,
              title: "Our vision",
              text: "A neighborhood shop that feels as easy to use as the best online stores, without losing the human touch.",
            },
          ].map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 0.08} y={20} className="h-full">
              <Tilt3D className="rounded-2xl" max={4}>
                <div className="group relative h-full overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-6">
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100"
                  />
                  <span
                    className="mb-3 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"
                    style={{ transform: "translateZ(24px)" }}
                  >
                    <Icon className="size-5" />
                  </span>
                  <h2 className="text-xl font-extrabold tracking-tight">
                    {title}
                  </h2>
                  <p className="mt-2 leading-relaxed text-muted-foreground">
                    {text}
                  </p>
                </div>
              </Tilt3D>
            </Reveal>
          ))}
        </section>

        {/* Values */}
        <section aria-labelledby="values-heading">
          <Reveal>
            <h2
              id="values-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              What we stand for
            </h2>
            <p className="mt-1 text-muted-foreground">
              Four things we do not compromise on.
            </p>
          </Reveal>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {VALUES.map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <Reveal delay={(i % 2) * 0.08} y={20} className="h-full">
                  <Tilt3D className="rounded-xl" max={5}>
                    <Card className="group h-full transition-colors hover:border-primary/40">
                      <CardHeader>
                        <span
                          className="mb-2 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                          style={{ transform: "translateZ(24px)" }}
                        >
                          <Icon className="size-5" />
                        </span>
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{text}</CardDescription>
                      </CardHeader>
                      <CardContent />
                    </Card>
                  </Tilt3D>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* What we offer */}
        <section aria-labelledby="offer-heading">
          <Reveal>
            <h2
              id="offer-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              What you will find here
            </h2>
          </Reveal>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OFFER.map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <Reveal delay={i * 0.06} y={18} className="h-full">
                  <div className="group h-full rounded-2xl border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg">
                    <span className="mb-3 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="font-bold">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {text}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works: sach mein sequence hai */}
        <section
          aria-labelledby="steps-heading"
          className="rounded-3xl border bg-muted/30 p-6 sm:p-8"
        >
          <Reveal>
            <h2
              id="steps-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              How buying from us works
            </h2>
          </Reveal>
          <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
                        className="absolute left-12 right-0 top-5 hidden h-px bg-gradient-to-r from-primary/40 to-transparent lg:block"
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

        {/* Promises */}
        <section
          aria-labelledby="promise-heading"
          className="grid items-center gap-6 lg:grid-cols-[1fr_1.2fr]"
        >
          <Reveal>
            <h2
              id="promise-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              Our promise to you
            </h2>
            <p className="mt-2 max-w-md text-muted-foreground">
              Simple commitments we keep on every order, big or small.
            </p>
          </Reveal>
          <ul className="grid gap-3 sm:grid-cols-2">
            {PROMISES.map((p, i) => (
              <li key={p}>
                <Reveal delay={i * 0.06} y={14} className="h-full">
                  <div className="flex h-full items-start gap-3 rounded-xl border bg-card p-4 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5">
                    <BadgeCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                    {p}
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* FAQ: native details, koi JS nahi */}
        <section aria-labelledby="faq-heading">
          <Reveal>
            <h2
              id="faq-heading"
              className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"
            >
              <MessageCircleQuestion className="size-6 text-primary" />{" "}
              Questions people ask us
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

        {/* Visit + CTA */}
        <Reveal y={20}>
          <section
            aria-labelledby="visit-heading"
            className="relative overflow-hidden rounded-3xl border bg-card p-6 sm:p-8"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl"
            />
            <h2
              id="visit-heading"
              className="relative text-2xl font-extrabold tracking-tight"
            >
              Come say hello
            </h2>
            <p className="relative mt-1 text-muted-foreground">
              Visit the shop, call, or send a message. We reply to everyone.
            </p>
            {contactRows.length > 0 && (
              <ul className="relative mt-5 grid gap-3 sm:grid-cols-3">
                {contactRows.map(({ icon: Icon, label, text, href }) => (
                  <li key={label} className="flex items-start gap-3 text-sm">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold text-muted-foreground">
                        {label}
                      </span>
                      {href ? (
                        <a
                          href={href}
                          className="font-semibold hover:text-primary"
                        >
                          {text}
                        </a>
                      ) : (
                        <span className="font-semibold">{text}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="relative mt-6 flex flex-wrap gap-3">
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
                href={to("/contact")}
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "group/ct",
                )}
              >
                <span className="relative">
                  Contact us
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/ct:scale-x-100"
                  />
                </span>
                <ArrowRight className="transition-transform duration-300 group-hover/ct:translate-x-1" />
              </Link>
            </div>
          </section>
        </Reveal>
      </div>
    </>
  );
}
