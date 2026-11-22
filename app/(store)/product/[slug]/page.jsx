import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { ProductDetail } from "@/components/product/product-detail";
import { ProductGrid } from "@/components/product/product-grid";
import { AiRecommendations, AiReviewSummary } from "@/components/ai/ai-product-blocks";
import { isAiConfigured } from "@/lib/ai/config";
import { SectionHeading } from "@/components/shared/section-heading";
import { findBySlug, getBrandName, selectRelated } from "@/services/catalog";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { ProductDetailsTabs } from "@/components/product/ProductDetailsTabs";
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
  const related = selectRelated(products, product);
  const reviews = await getApprovedReviews(product.id);

  return (
    <>
      <PageHeader
        title={product.name}
        crumbs={[
          { label: "Shop", href: "/shop" },
          { label: getBrandName(product.brand), href: `/brands/${product.brand}` },
          { label: product.name },
        ]}
      />
      <div className="container-page py-10">
        <ProductDetail product={product} />
        <ProductDetailsTabs product={product} reviews={reviews} />
        {isAiConfigured() && (
          <div className="mt-16 grid gap-6 md:grid-cols-2">
            <AiReviewSummary productId={product.id} />
            <AiRecommendations productId={product.id} />
          </div>
        )}
        {related.length > 0 && (
          <section className="mt-24" aria-labelledby="related-heading">
            <SectionHeading id="related-heading" eyebrow="You may also like" title="Related products" />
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
