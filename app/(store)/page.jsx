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
import { selectFeatured, selectLatest } from "@/services/catalog";
import { getCatalogProducts } from "@/services/server/catalog";

export default async function HomePage() {
  const products = await getCatalogProducts();
  return (
    <>
      <Hero products={selectFeatured(products).length > 0 ? selectFeatured(products) : selectLatest(products)} />
      <StatsStrip />
      <Scroll3D><CategoryGrid /></Scroll3D>
      <BudgetShop />
      <ProductSection
        id="featured-heading"
        title="Featured products"
        description="Our team's top picks this month."
        href="/shop"
        products={selectFeatured(products)}
      />
      <Scroll3D>
        <Offers products={products} />
      </Scroll3D>
      <ProductSection
        id="latest-heading"
        title="New arrivals"
        href="/shop"
        products={selectLatest(products)}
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
    </>
  );
}
