import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { ProductGrid } from "@/components/product/product-grid";
import { deriveCategories } from "@/lib/catalog/taxonomy";
import { selectByCategory } from "@/services/catalog";
import { getCatalogProducts } from "@/services/server/catalog";
import { getCategoryList } from "@/services/server/categories";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const category = deriveCategories(await getCatalogProducts(), await getCategoryList()).find((c) => c.slug === slug);
  return category ? { title: category.name, description: category.text } : {};
}

async function CategoryContent({ params }) {
  const { slug } = await params;
  const all = await getCatalogProducts();
  const category = deriveCategories(all, await getCategoryList()).find((c) => c.slug === slug);
  if (!category) notFound();
  const products = selectByCategory(all, slug);

  return (
    <>
      <PageHeader
        title={category.name}
        description={category.text}
        crumbs={[{ label: "Categories", href: "/shop" }, { label: category.name }]}
      />
      <div className="container-page py-10">
        <ProductGrid products={products} />
      </div>
    </>
  );
}

// params ko Suspense ke andar resolve karte hain taake navigation instant rahe (Next 16 instant shell).
export default function CategoryPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton variant="grid" />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}
