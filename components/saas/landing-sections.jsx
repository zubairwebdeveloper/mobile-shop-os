import Link from "next/link";
import { BarChart3, Check, ClipboardList, Globe, ShieldCheck, ShoppingBag, Sparkles, Store, Users, Wrench } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { PLANS, PLAN_IDS, TRIAL_DAYS } from "@/lib/saas/plans";

const FEATURES = [
  [Store, "Your own storefront", "A fast, mobile-friendly shop at your-shop.domain with your name, logo and products."],
  [ShoppingBag, "Orders & checkout", "Cash-on-delivery orders, coupons and status tracking from one inbox."],
  [ClipboardList, "Inventory & purchases", "Stock, suppliers, purchase orders and low-stock alerts."],
  [ShieldCheck, "IMEI & warranties", "Track every device by IMEI and let customers check warranty."],
  [Wrench, "Repairs & trade-ins", "Job cards, support tickets and trade-in quotes in one place."],
  [Sparkles, "AI assistant", "Product search and admin help powered by Gemini (Growth and Pro)."],
  [BarChart3, "Sales reports", "Revenue, profit and best sellers at a glance."],
  [Users, "Staff roles", "Give each person only the access their job needs."],
  [Globe, "Custom domain", "Start on a subdomain, connect your own domain when ready."],
];

const STEPS = [
  ["Create your shop", "Pick a name and web address. Takes about a minute."],
  ["Add your products", "Upload photos, set colors, storage options and specs."],
  ["Start selling", "Share your link. Orders arrive in your dashboard."],
];

const FAQS = [
  ["Do I need a credit card to start?", `No. Every new shop gets a ${TRIAL_DAYS}-day trial with all Growth features. Afterwards your shop stays online on the free Starter plan.`],
  ["Can I use my own domain?", "Yes. Your shop starts on a subdomain and the platform team can connect your own domain."],
  ["How do I pay for a plan?", "Billing is manual for now: pay by bank, Easypaisa or JazzCash and your plan is activated."],
  ["Is my shop data separate from other shops?", "Yes. Every shop's data is stored separately and only your staff can open your dashboard."],
  ["What happens if I exceed my plan limits?", "You keep access, but new orders or staff above the limit are blocked until you upgrade."],
];

export function Features() {
  return (
    <section id="features" className="container-page scroll-mt-20 py-20">
      <SectionHeading eyebrow="Features" title="Everything a mobile shop needs" description="Stop juggling notebooks and chat groups. Run the whole shop from one dashboard." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(([Icon, title, text]) => (
          <div key={title} className="rounded-2xl border bg-card p-5 transition-shadow hover:shadow-soft">
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
            <h3 className="mt-4 text-base font-bold">{title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 bg-muted/40 py-20">
      <div className="container-page">
        <SectionHeading eyebrow="How it works" title="Live in three steps" />
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="relative rounded-2xl border bg-card p-6">
              <span className="grid size-9 place-items-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
              <h3 className="mt-4 text-lg font-bold">{t}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{d}</p>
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
      <SectionHeading eyebrow="Pricing" title="Simple plans, grow when you do" description={`Start free. All new shops try Growth features for ${TRIAL_DAYS} days.`} />
      <div className="grid gap-5 md:grid-cols-3">
        {PLAN_IDS.map((id) => {
          const p = PLANS[id];
          const hot = id === "growth";
          return (
            <div key={id} className={cn("relative flex flex-col rounded-3xl border bg-card p-6", hot && "border-primary shadow-soft ring-1 ring-primary")}>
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
              <Link href="/signup" className={cn(buttonVariants({ variant: hot ? "default" : "outline", size: "lg" }), "mt-6")}>Start free trial</Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className="container-page max-w-3xl scroll-mt-20 pb-10">
      <SectionHeading eyebrow="FAQ" title="Questions, answered" />
      <Accordion type="single" collapsible>
        {FAQS.map(([q, a], i) => (
          <AccordionItem key={q} value={`f${i}`}>
            <AccordionTrigger>{q}</AccordionTrigger>
            <AccordionContent>{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="container-page py-10">
      <div className="rounded-3xl bg-brand-dark p-10 text-center text-white sm:p-14">
        <h2 className="text-3xl font-extrabold sm:text-4xl">Ready to take your shop online?</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/75">Create your shop today. No card, no setup fee.</p>
        <Link href="/signup" className={cn(buttonVariants({ size: "lg" }), "mt-7")}>Create your shop</Link>
      </div>
    </section>
  );
}
