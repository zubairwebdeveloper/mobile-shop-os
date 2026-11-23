import { Hero } from "@/components/home/hero";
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
import { selectFeatured, selectLatest } from "@/services/catalog";
import { getCatalogProducts } from "@/services/server/catalog";

export default async function HomePage() {
  const products = await getCatalogProducts();
  return (
    <>
      <Hero products={selectFeatured(products).length > 0 ? selectFeatured(products) : selectLatest(products)} />
      <CategoryGrid />
      <ProductSection
        id="featured-heading"
        title="Featured products"
        description="Our team's top picks this month."
        href="/shop"
        products={selectFeatured(products)}
      />
      <Offers products={products} />
      <ProductSection
        id="latest-heading"
        title="New arrivals"
        href="/shop"
        products={selectLatest(products)}
      />
      <BrandStrip />
      <TrustBar />
      <FinderPromo />
      <AiPromo />
      <ReviewsSection />
      <BlogSection />
      <Newsletter />
    </>
  );
}
