import Link from "next/link";
import {
  ArrowRight,
  Headphones,
  MessageCircleQuestion,
  ChevronDown,
  Search,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ContactForm } from "@/components/contact/contact-form";
import { ContactInfo } from "@/components/contact/contact-info";
import { Reveal } from "@/components/animations/reveal";
import { Tilt3D } from "@/components/saas/tilt-3d";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Contact",
  description: "Get in touch for product enquiries, orders and repairs.",
};

const TIPS = [
  {
    title: "Product question",
    text: "Mention the model name and colour so we can check stock for you.",
  },
  {
    title: "About an order",
    text: "Include your order number and the phone number you ordered with.",
  },
  {
    title: "Repair or warranty",
    text: "Tell us the model, what is wrong, and when you bought it.",
  },
];

const FAQ = [
  {
    q: "How quickly will you reply?",
    a: "We try to answer every message as soon as we can. Calling the shop is the fastest way for anything urgent.",
  },
  {
    q: "Can I check stock before visiting?",
    a: "Yes. Call or message us with the model, and we will confirm it is on the shelf.",
  },
  {
    q: "I am not sure which phone to buy.",
    a: "Use the phone finder or the AI advisor, or just tell us your budget in the message.",
  },
];

const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function ContactPage() {
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  const c = SITE.contact ?? {};
  const tel = c.phone ? String(c.phone).replace(/[^\d+]/g, "") : "";

  // Sirf wohi rows jin ki value maujood hai. Hours tab dikhte hain jab settings mein ho.
  const rows = [
    c.phone && {
      icon: "phone",
      label: "Phone",
      value: c.phone,
      href: `tel:${tel}`,
      action: "Call now",
      copyable: true,
    },
    c.email && {
      icon: "email",
      label: "Email",
      value: c.email,
      href: `mailto:${c.email}`,
      action: "Send an email",
      copyable: true,
    },
    c.address && {
      icon: "address",
      label: "Visit us",
      value: c.address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}`,
      action: "Open in maps",
      external: true,
      copyable: true,
    },
    c.hours && { icon: "hours", label: "Hours", value: c.hours },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title="Contact us"
        description="Questions about a phone, an order or a repair? We are happy to help."
        crumbs={[{ label: "Contact" }]}
      />
      <div className="container-page space-y-14 py-10">
        <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <ContactForm />
          <div className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
            <Tilt3D className="rounded-xl" max={3}>
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="text-xl">Shop details</CardTitle>
                  <CardDescription>
                    Tap to call, email or open the map.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {rows.length ? (
                    <ContactInfo rows={rows} />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Shop contact details have not been added yet. Use the form
                      and we will get back to you.
                    </p>
                  )}
                </CardContent>
              </Card>
            </Tilt3D>

            <Reveal y={14}>
              <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-5">
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-primary/15 blur-2xl"
                />
                <p className="relative flex items-center gap-2 font-bold">
                  <Sparkles
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />{" "}
                  Want a quick answer?
                </p>
                <p className="relative mt-1 text-sm text-muted-foreground">
                  Ask the AI advisor about phones and budgets, any time.
                </p>
                <Link
                  href={to("/ai")}
                  className="group/ai relative mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="relative">
                    Ask the AI advisor
                    <span
                      aria-hidden
                      className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/ai:scale-x-100"
                    />
                  </span>
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover/ai:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>

        {/* Message se pehle kya likhein */}
        <section aria-labelledby="tips-heading">
          <Reveal>
            <h2
              id="tips-heading"
              className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"
            >
              <Headphones className="size-6 text-primary" aria-hidden="true" />{" "}
              Help us help you faster
            </h2>
            <p className="mt-1 text-muted-foreground">
              A few details in your first message save a back and forth.
            </p>
          </Reveal>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {TIPS.map(({ title, text }, i) => (
              <li key={title}>
                <Reveal delay={i * 0.07} y={18} className="h-full">
                  <div className="group h-full rounded-2xl border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg motion-reduce:hover:translate-y-0">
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

        {/* FAQ: native details */}
        <section aria-labelledby="contact-faq">
          <Reveal>
            <h2
              id="contact-faq"
              className="flex items-center gap-2 text-2xl font-extrabold tracking-tight"
            >
              <MessageCircleQuestion
                className="size-6 text-primary"
                aria-hidden="true"
              />{" "}
              Before you write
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
            aria-labelledby="contact-cta"
            className="relative overflow-hidden rounded-3xl border bg-card p-6 sm:p-8"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl"
            />
            <h2
              id="contact-cta"
              className="relative text-2xl font-extrabold tracking-tight"
            >
              Just browsing?
            </h2>
            <p className="relative mt-1 text-muted-foreground">
              See what is in stock, or let the phone finder do the narrowing.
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
                  <ShoppingBag className="size-4" aria-hidden="true" /> Browse
                  the shop{" "}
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
          </section>
        </Reveal>
      </div>
    </>
  );
}
