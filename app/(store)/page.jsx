import Link from "next/link";
import {
  ArrowRight,
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
} from "lucide-react";
import { Hero } from "@/components/home/hero";
import { StatsStrip } from "@/components/home/stats-strip";
import { BrandStrip } from "@/components/home/brand-strip";
import { TrustBar } from "@/components/home/trust-bar";
import { CategoryGrid } from "@/components/home/category-grid";
import { ProductSection } from "@/components/home/product-section";
import { Offers } from "@/components/home/offers";
import { FinderPromo } from "@/components/home/finder-promo";
import { AiPromo } from "@/components/home/ai-promo";
import { ReviewsSection } from "@/components/home/reviews-section";
import { BlogSection } from "@/components/home/blog-section";
import { Newsletter } from "@/components/home/newsletter";
import { BudgetShop } from "@/components/home/budget-shop";
import { HowItWorks } from "@/components/home/how-it-works";
import { Scroll3D } from "@/components/animations/scroll-3d";
import { Reveal } from "@/components/animations/reveal";
import { buttonVariants } from "@/components/ui/button";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";
import { selectFeatured, selectLatest } from "@/services/catalog";
import { getCatalogProducts } from "@/services/server/catalog";

const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function HomePage() {
  const products = await getCatalogProducts();
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  // Pehle selectFeatured() teen baar chalta tha: ab ek baar.
  const featured = selectFeatured(products);
  const latest = selectLatest(products);
  const c = SITE.contact ?? {};
  const tel = c.phone ? String(c.phone).replace(/[^\d+]/g, "") : "";
  const contactRows = [
    c.phone && {
      icon: Phone,
      label: "Call",
      text: c.phone,
      href: `tel:${tel}`,
    },
    c.email && {
      icon: Mail,
      label: "Email",
      text: c.email,
      href: `mailto:${c.email}`,
    },
    c.address && { icon: MapPin, label: "Visit", text: c.address },
    c.hours && { icon: Clock, label: "Hours", text: c.hours },
  ].filter(Boolean);

  return (
    <>
      <Hero products={featured.length > 0 ? featured : latest} />
      <StatsStrip />
      <Scroll3D>
        <CategoryGrid />
      </Scroll3D>
      <BudgetShop />
      <ProductSection
        id="featured-heading"
        title="Featured products"
        description="Our team's top picks this month."
        href="/shop"
        products={featured}
      />
      <Scroll3D>
        <Offers products={products} />
      </Scroll3D>
      <ProductSection
        id="latest-heading"
        title="New arrivals"
        href="/shop"
        products={latest}
      />
      <BrandStrip />
      <Scroll3D>
        <TrustBar />
      </Scroll3D>
      <HowItWorks />
      <Scroll3D>
        <FinderPromo />
      </Scroll3D>
      <Scroll3D>
        <AiPromo />
      </Scroll3D>
      <ReviewsSection />
      <BlogSection />
      <Newsletter />

      {/* Aakhir mein: dukaan aur madad */}
      <section aria-labelledby="home-visit" className="container-page pb-16">
        <Reveal y={20}>
          <div className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-10">
            <span
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary/15 blur-3xl"
            />
            <h2
              id="home-visit"
              className="relative font-heading text-2xl font-extrabold tracking-tight sm:text-3xl"
            >
              Visit {SITE.shortName ?? SITE.name}
            </h2>
            <p className="relative mt-2 max-w-xl text-muted-foreground">
              See the phones in person, ask questions, or order from your phone
              and pick it up. Whatever suits you.
            </p>

            {contactRows.length > 0 && (
              <ul className="relative mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {contactRows.map(({ icon: Icon, label, text, href }) => (
                  <li key={label} className="flex items-start gap-3 text-sm">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-muted-foreground">
                        {label}
                      </span>
                      {href ? (
                        <a
                          href={href}
                          className="break-words font-semibold hover:text-primary"
                        >
                          {text}
                        </a>
                      ) : (
                        <span className="break-words font-semibold">
                          {text}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="relative mt-7 flex flex-wrap gap-3">
              <Link
                href={to("/shop")}
                className={cn(buttonVariants({ size: "lg" }), sweep)}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  <ShoppingBag className="size-4" aria-hidden="true" /> Shop now{" "}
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
              <Link
                href={to("/faq")}
                className="group/fq inline-flex items-center gap-2 px-2 text-sm font-semibold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <HelpCircle className="size-4" aria-hidden="true" />
                <span className="relative">
                  Read the FAQ
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/fq:scale-x-100"
                  />
                </span>
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
