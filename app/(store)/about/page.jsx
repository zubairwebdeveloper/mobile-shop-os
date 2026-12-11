import Link from "next/link";
import { ArrowRight, Handshake, Mail, MapPin, Phone, ShieldCheck, Sparkles, Store } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { CountUp } from "@/components/animations/count-up";
import { PageHeader } from "@/components/shared/page-header";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  { icon: ShieldCheck, title: "Genuine, always", text: "Every device is verified and sold with clear warranty terms." },
  { icon: Handshake, title: "Honest advice", text: "We recommend what fits your needs and budget, not what earns more." },
  { icon: Store, title: "Local roots, modern shop", text: "A trusted neighborhood mobile shop with a premium digital experience." },
  { icon: Sparkles, title: "Technology that helps", text: "Smart tools like phone finder and AI guidance make choosing easier." },
];

// Underline + sliding arrow (sirf CSS).
const sweep = "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function AboutPage() {
  const SITE = await currentSite();
  // Sirf asli numbers: is shop ke products aur brands.
  const [products, brands] = await Promise.all([getCatalogProducts(), getBrandList()]);
  const productCount = Array.isArray(products) ? products.length : 0;
  const brandCount = Array.isArray(brands) ? brands.length : 0;
  const c = SITE.contact ?? {};
  const contactRows = [
    c.phone && { icon: Phone, label: "Call", text: c.phone, href: `tel:${String(c.phone).replace(/[^\d+]/g, "")}` },
    c.email && { icon: Mail, label: "Email", text: c.email, href: `mailto:${c.email}` },
    c.address && { icon: MapPin, label: "Visit", text: c.address },
  ].filter(Boolean);

  return (
    <>
      <PageHeader title={`About ${SITE.shortName}`} description={SITE.tagline} crumbs={[{ label: "About" }]} />
      <div className="container-page py-12">
        <Reveal>
          <p className="max-w-3xl text-lg leading-relaxed text-muted-foreground">
            {SITE.name} was built to make buying a smartphone simple and trustworthy. We combine a hands-on retail
            shop with modern technology so you can compare, choose and buy with confidence, and get support long after
            the sale.
          </p>
        </Reveal>

        {(productCount > 0 || brandCount > 0) && (
          <Reveal delay={0.05} y={16}>
            <dl className="mt-8 grid max-w-md grid-cols-2 gap-3">
              {[["Products in store", productCount], ["Brands", brandCount]].map(([k, v]) => (
                <Tilt3D key={k} className="rounded-2xl" max={5}>
                  <div className="h-full rounded-2xl border bg-card p-4">
                    <dd className="font-heading text-3xl font-extrabold"><CountUp value={v} /></dd>
                    <dt className="text-sm text-muted-foreground">{k}</dt>
                  </div>
                </Tilt3D>
              ))}
            </dl>
          </Reveal>
        )}

        <ul className="mt-10 grid gap-5 sm:grid-cols-2">
          {VALUES.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <Reveal delay={(i % 2) * 0.08} y={20} className="h-full">
                <Tilt3D className="rounded-xl" max={5}>
                  <Card className="group h-full transition-colors hover:border-primary/40">
                    <CardHeader>
                      <span className="mb-2 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" style={{ transform: "translateZ(24px)" }}>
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

        <Reveal y={20}>
          <section aria-labelledby="visit-heading" className="mt-12 rounded-3xl border bg-card p-6 sm:p-8">
            <h2 id="visit-heading" className="text-2xl font-extrabold tracking-tight">Come say hello</h2>
            {contactRows.length > 0 && (
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {contactRows.map(({ icon: Icon, label, text, href }) => (
                  <li key={label} className="flex items-start gap-3 text-sm">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>
                    <span>
                      <span className="block text-xs font-semibold text-muted-foreground">{label}</span>
                      {href ? <a href={href} className="font-semibold hover:text-primary">{text}</a> : <span className="font-semibold">{text}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={withBase(SITE.base, "/shop")} className={cn(buttonVariants({ size: "lg" }), sweep)}>
                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100" />
                <span className="relative flex items-center gap-2">Browse the shop <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1.5" /></span>
              </Link>
              <Link href={withBase(SITE.base, "/contact")} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "group/ct")}>
                <span className="relative">
                  Contact us
                  <span aria-hidden="true" className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/ct:scale-x-100" />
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
