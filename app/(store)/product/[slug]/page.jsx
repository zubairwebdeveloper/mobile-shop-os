import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CircleCheck,
  Headphones,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { ProductDetail } from "@/components/product/product-detail";
import { ProductGrid } from "@/components/product/product-grid";
import {
  AiRecommendations,
  AiReviewSummary,
} from "@/components/ai/ai-product-blocks";
import { ShareBar } from "@/components/blog/share-bar";
import { Reveal } from "@/components/animations/reveal";
import { isAiConfigured } from "@/lib/ai/config";
import { SectionHeading } from "@/components/shared/section-heading";
import { findBySlug, getBrandName, selectRelated } from "@/services/catalog";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { ProductDetailsTabs } from "@/components/product/ProductDetailsTabs";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { getApprovedReviews } from "@/services/server/reviews";
import { getCatalogProducts } from "@/services/server/catalog";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = findBySlug(await getCatalogProducts(), slug);
  return product ? { title: product.name, description: product.summary } : {};
}

async function ProductContent({ params }) {
  const { slug } = await params;
  const products = await getCatalogProducts();
  const product = findBySlug(products, slug);
  if (!product) notFound();
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  const related = selectRelated(products, product);
  const reviews = await getApprovedReviews(product.id);

  // Sirf asli cheezein: stock, warranty field, rating. Koi banaya hua claim nahi.
  const inStock = product.stock > 0;
  const facts = [
    {
      icon: CircleCheck,
      text: inStock ? "In stock" : "Currently out of stock",
      tone: inStock ? "text-accent" : "text-destructive",
    },
    product.warranty && { icon: ShieldCheck, text: product.warranty },
    { icon: Truck, text: "Delivery options at checkout" },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title={product.name}
        crumbs={[
          { label: "Shop", href: to("/shop") },
          {
            label: getBrandName(product.brand),
            href: to(`/brands/${product.brand}`),
          },
          { label: product.name },
        ]}
      />
      <div className="container-page py-10">
        <ProductDetail product={product} />

        {/* Trust strip + share */}
        <Reveal y={14}>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-4">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {facts.map(({ icon: Icon, text, tone }) => (
                <li key={text} className="flex min-w-0 items-center gap-2">
                  <Icon
                    className={`size-4 shrink-0 ${tone ?? "text-primary"}`}
                    aria-hidden="true"
                  />
                  <span className="break-words font-medium">{text}</span>
                </li>
              ))}
            </ul>
            <ShareBar title={product.name} />
          </div>
        </Reveal>

        <ProductDetailsTabs product={product} reviews={reviews} />

        {isAiConfigured() && (
          <div className="mt-16 grid gap-6 md:grid-cols-2">
            <AiReviewSummary productId={product.id} />
            <AiRecommendations productId={product.id} />
          </div>
        )}

        {/* Madad chahiye? */}
        <Reveal y={18}>
          <section
            aria-labelledby="help-heading"
            className="relative mt-16 overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/15 blur-3xl"
            />
            <h2
              id="help-heading"
              className="relative text-xl font-extrabold tracking-tight sm:text-2xl"
            >
              Not sure this is the right one?
            </h2>
            <p className="relative mt-1 max-w-xl text-muted-foreground">
              Compare it with other phones using the finder, or ask us a
              question before you buy.
            </p>
            <div className="relative mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold">
              {[
                { href: to("/finder"), icon: Sparkles, label: "Phone finder" },
                isAiConfigured() && {
                  href: to("/ai"),
                  icon: Sparkles,
                  label: "Ask the AI advisor",
                },
                {
                  href: to("/contact"),
                  icon: Headphones,
                  label: "Contact the shop",
                },
              ]
                .filter(Boolean)
                .map(({ href, icon: Icon, label }) => (
                  <Link
                    key={label}
                    href={href}
                    className="group/h inline-flex items-center gap-2 text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    <span className="relative">
                      {label}
                      <span
                        aria-hidden
                        className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/h:scale-x-100"
                      />
                    </span>
                    <ArrowRight
                      className="size-4 transition-transform duration-300 group-hover/h:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
            </div>
          </section>
        </Reveal>

        {related.length > 0 && (
          <section className="mt-24" aria-labelledby="related-heading">
            <SectionHeading
              id="related-heading"
              eyebrow="You may also like"
              title="Related products"
            />
            <ProductGrid products={related} columns="lg:grid-cols-4" />
          </section>
        )}
        <RecentlyViewed currentId={product.id} />
      </div>
    </>
  );
}

// params ko Suspense ke andar resolve karte hain taake navigation instant rahe (Next 16 instant shell).
export default function ProductPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton variant="detail" />}>
      <ProductContent params={params} />
    </Suspense>
  );
}
