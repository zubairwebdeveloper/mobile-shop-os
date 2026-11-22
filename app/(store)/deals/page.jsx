import { Flame } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ProductGrid } from "@/components/product/product-grid";
import { selectDeals } from "@/services/catalog";
import { getCatalogProducts } from "@/services/server/catalog";

export const metadata = {
  title: "Deals",
  description: "Discounted smartphones and accessories with full warranty.",
};

export default async function DealsPage() {
  const deals = selectDeals(await getCatalogProducts());
  return (
    <>
      <PageHeader
        title="Hot deals"
        description="Biggest savings first. Prices and stock are updated live from our catalog."
        crumbs={[{ label: "Deals" }]}
      />
      <div className="container-page py-10">
        <p className="mb-6 flex items-center gap-2 text-sm font-semibold text-accent">
          <Flame className="size-4" /> {deals.length} discounted products
        </p>
        <ProductGrid products={deals} />
      </div>
    </>
  );
}
