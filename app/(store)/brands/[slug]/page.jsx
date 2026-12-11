import { Suspense, cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { ProductGrid } from "@/components/product/product-grid";
import { buttonVariants } from "@/components/ui/button";
import { deriveBrands } from "@/lib/catalog/taxonomy";
import { selectByBrand } from "@/services/catalog";
import { getCatalogProducts } from "@/services/server/catalog";

// Metadata aur page dono ko catalog chahiye: cache() se ek request mein sirf ek baar fetch hota hai
// (pehle getCatalogProducts() teen baar chalta tha).
const loadCatalog = cache(() => getCatalogProducts());

async function findBrand(slug) {
  const catalog = await loadCatalog();
  const brand = deriveBrands(catalog).find((b) => b.slug === slug);
  return { brand, catalog };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { brand } = await findBrand(slug);
  if (!brand) return { title: "Brand not found" };
  return {
    title: brand.name,
    description: brand.tagline || `Products from ${brand.name}`,
  };
}

async function BrandContent({ params }) {
  const { slug } = await params;
  const { brand, catalog } = await findBrand(slug);
  if (!brand) notFound();
  const products = selectByBrand(catalog, slug) ?? [];

  return (
    <>
      <PageHeader
        title={brand.name}
        description={brand.tagline || `Products from ${brand.name}`}
        crumbs={[{ label: "Brands", href: "/shop" }, { label: brand.name }]}
      />
      <div className="container-page py-10">
        {products.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-dashed p-8 text-center">
            <p className="font-semibold">No {brand.name} products right now</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Check back soon, or browse everything we have in stock.
            </p>
            <Link
              href="/shop"
              className={buttonVariants({ className: "mt-5" })}
            >
              Browse the shop
            </Link>
          </div>
        ) : (
          <>
            <p
              className="mb-5 text-sm text-muted-foreground"
              aria-live="polite"
            >
              {products.length} product{products.length === 1 ? "" : "s"}
            </p>
            <ProductGrid products={products} />
          </>
        )}
      </div>
    </>
  );
}

// params ko Suspense ke andar resolve karte hain taake navigation instant rahe (Next 16 instant shell).
export default function BrandPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton variant="grid" />}>
      <BrandContent params={params} />
    </Suspense>
  );
}
