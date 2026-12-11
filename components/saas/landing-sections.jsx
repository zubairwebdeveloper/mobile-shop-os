import Link from "next/link";
import { ArrowRight, BarChart3, Check, ClipboardList, Globe, ShieldCheck, ShoppingBag, Sparkles, Store, Users, Wrench } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Reveal } from "@/components/animations/reveal";
import { Magnetic } from "@/components/animations/magnetic";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { cn } from "@/lib/utils";
import { PLANS, PLAN_IDS, TRIAL_DAYS } from "@/lib/saas/plans";

const FEATURES = [
  [Store, "Your own storefront", "A fast, mobile-friendly shop at a link like /shop/your-name with your name, logo and products."],
  [ShoppingBag, "Orders & checkout", "Cash-on-delivery orders, coupons and status tracking from one inbox."],
  [ClipboardList, "Inventory & purchases", "Stock, suppliers, purchase orders and low-stock alerts."],
  [ShieldCheck, "IMEI & warranties", "Track every device by IMEI and let customers check warranty."],
  [Wrench, "Repairs & trade-ins", "Job cards, support tickets and trade-in quotes in one place."],
  [Sparkles, "AI assistant", "Product search and admin help powered by Gemini (Growth and Pro)."],
  [BarChart3, "Sales reports", "Revenue, profit and best sellers at a glance."],
  [Users, "Staff roles", "Give each person only the access their job needs."],
  [Globe, "Custom domain", "Start on your shop link. The platform team can connect your own domain when the platform has one."],
];

const STEPS = [
  ["Create your shop", "Pick a name and web address. Takes about a minute."],
  ["Add your products", "Upload photos, set colors, storage options and specs."],
  ["Start selling", "Share your link. Orders arrive in your dashboard."],
];

const FAQS = [
  ["Do I need a credit card to start?", `No. Every new shop gets a ${TRIAL_DAYS}-day trial with all Growth features. Afterwards your shop stays online on the free Starter plan.`],
  ["Can I use my own domain?", "Your shop starts on a link like /shop/your-name. The platform team can connect your own domain when the platform runs on a domain that supports it."],
  ["How do I pay for a plan?", "Billing is manual for now: pay by bank, Easypaisa or JazzCash and your plan is activated."],
  ["Is my shop data separate from other shops?", "Yes. Every shop's data is stored separately and only your staff can open your dashboard."],
  ["What happens if I exceed my plan limits?", "You keep access, but new orders or staff above the limit are blocked until you upgrade."],
];

// Underline + sliding arrow wali CTA (sirf CSS, server-safe).
const sweep = "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";
function CtaFill({ light }) {
  return <span aria-hidden="true" className={cn("absolute inset-0 origin-left scale-x-0 transition-transform duration-500 ease-out group-hover/cta:scale-x-100", light ? "bg-black/10" : "bg-white/20")} />;
}

export function Features() {
  return (
    <section id="features" className="container-page scroll-mt-20 py-20">
      <Reveal>
        <SectionHeading eyebrow="Features" title="Everything a mobile shop needs" description="Stop juggling notebooks and chat groups. Run the whole shop from one dashboard." />
      </Reveal>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(([Icon, title, text], i) => (
          <Reveal key={title} delay={(i % 3) * 0.07} y={18} className="h-full">
            <Tilt3D className="rounded-2xl">
              <div className="group h-full rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" style={{ transform: "translateZ(24px)" }}>
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-bold">{title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
              </div>
            </Tilt3D>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 bg-muted/40 py-20">
      <div className="container-page">
        <Reveal>
          <SectionHeading eyebrow="How it works" title="Live in three steps" />
        </Reveal>
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="relative">
              <Reveal delay={i * 0.12} y={20} className="h-full">
                <Tilt3D className="rounded-2xl">
                  <div className="h-full rounded-2xl border bg-card p-6">
                    <span className="grid size-9 place-items-center rounded-full bg-primary font-display font-bold text-primary-foreground" style={{ transform: "translateZ(24px)" }}>{i + 1}</span>
                    <h3 className="mt-4 text-lg font-bold">{t}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">{d}</p>
                  </div>
                </Tilt3D>
              </Reveal>
              {i < STEPS.length - 1 && <ArrowRight aria-hidden="true" className="absolute top-1/2 -right-5 z-10 hidden size-5 -translate-y-1/2 text-primary md:block" />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const money = (n) => (n === 0 ? "Free" : `Rs. ${n.toLocaleString("en-PK")}`);

export function Pricing() {
  return (
    <section id="pricing" className="container-page scroll-mt-20 py-20">
      <Reveal>
        <SectionHeading eyebrow="Pricing" title="Simple plans, grow when you do" description={`Start free. All new shops try Growth features for ${TRIAL_DAYS} days.`} />
      </Reveal>
      <div className="grid gap-5 md:grid-cols-3">
        {PLAN_IDS.map((id, i) => {
          const p = PLANS[id];
          const hot = id === "growth";
          return (
            <Reveal key={id} delay={i * 0.1} y={22} className="h-full">
              <Tilt3D className="rounded-3xl">
                <div className={cn("relative flex h-full flex-col rounded-3xl border bg-card p-6", hot && "border-primary shadow-soft ring-1 ring-primary")}>
                  {hot && <Badge className="absolute -top-3 left-6">Most popular</Badge>}
                  <h3 className="font-display text-lg font-bold">{p.name}</h3>
                  <p className="mt-3 font-display text-4xl font-extrabold">{money(p.pricePkr)}{p.pricePkr > 0 && <span className="text-base font-medium text-muted-foreground"> /mo</span>}</p>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                    {[`${p.limits.staff} staff accounts`, `${p.limits.ordersPerMonth.toLocaleString("en-PK")} orders per month`, p.features.ai ? "AI assistant" : null, p.features.reports ? "Sales reports" : null, "Your own storefront"]
                      .filter(Boolean)
                      .map((t) => (
                        <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" /> {t}</li>
                      ))}
                  </ul>
                  <Link href="/signup" className={cn(buttonVariants({ variant: hot ? "default" : "outline", size: "lg" }), sweep, "mt-6")}>
                    <CtaFill light={!hot} />
                    <span className="relative flex items-center gap-2">
                      Start free trial <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                    </span>
                  </Link>
                </div>
              </Tilt3D>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className="container-page max-w-3xl scroll-mt-20 pb-10">
      <Reveal>
        <SectionHeading eyebrow="FAQ" title="Questions, answered" />
      </Reveal>
      <Reveal delay={0.08} y={16}>
        <Accordion type="single" collapsible>
          {FAQS.map(([q, a], i) => (
            <AccordionItem key={q} value={`f${i}`}>
              <AccordionTrigger>{q}</AccordionTrigger>
              <AccordionContent>{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Reveal>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="container-page py-10">
      <Reveal>
        <div className="rounded-3xl bg-brand-dark p-10 text-center text-white sm:p-14">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Ready to take your shop online?</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/75">Create your shop today. No card, no setup fee.</p>
          <div className="mt-7 inline-block">
            <Magnetic strength={10}>
              <Link href="/signup" className={cn(buttonVariants({ size: "lg" }), sweep)}>
                <CtaFill />
                <span className="relative flex items-center gap-2">
                  Create your shop <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
            </Magnetic>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
