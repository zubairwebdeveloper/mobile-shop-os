import { Suspense, cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Boxes,
  CircleCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Tags,
} from "lucide-react";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { BrandProducts } from "@/components/brand/brand-products";
import { PriceTag } from "@/components/product/price-tag";
import { Reveal } from "@/components/animations/reveal";
import { CountUp } from "@/components/animations/count-up";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { buttonVariants } from "@/components/ui/button";
import { deriveCategories } from "@/lib/catalog/taxonomy";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";
import { selectByCategory } from "@/services/catalog";
import { getCatalogProducts } from "@/services/server/catalog";
import { getCategoryList } from "@/services/server/categories";

// Metadata aur page dono ko catalog chahiye: cache() se ek request mein sirf ek baar fetch hota hai.
const loadAll = cache(async () => {
  const [all, cats] = await Promise.all([
    getCatalogProducts(),
    getCategoryList(),
  ]);
  return { all, cats };
});

async function findCategory(slug) {
  const { all, cats } = await loadAll();
  return {
    all,
    category: deriveCategories(all, cats).find((c) => c.slug === slug),
  };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { category } = await findCategory(slug);
  return category ? { title: category.name, description: category.text } : {};
}

const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

async function CategoryContent({ params }) {
  const { slug } = await params;
  const { all, category } = await findCategory(slug);
  if (!category) notFound();
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  const products = selectByCategory(all, slug) ?? [];

  // Sirf asli numbers: is category ke products se.
  const inStock = products.filter((p) => p.stock > 0).length;
  const prices = products
    .map((p) => Number(p.price))
    .filter((n) => Number.isFinite(n) && n > 0);
  const lowest = prices.length ? Math.min(...prices) : null;
  const brandCounts = new Map();
  products.forEach((p) => {
    const b = p.brandName || p.brand;
    if (b) brandCounts.set(b, (brandCounts.get(b) ?? 0) + 1);
  });
  const brands = [...brandCounts.entries()].sort((a, b) => b[1] - a[1]);

  const stats = [
    {
      icon: Boxes,
      label: "Products",
      node: <CountUp value={products.length} />,
    },
    { icon: CircleCheck, label: "In stock", node: <CountUp value={inStock} /> },
    lowest != null && {
      icon: Tag,
      label: "Starting from",
      node: <PriceTag price={lowest} size="sm" />,
    },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title={category.name}
        description={category.text}
        crumbs={[
          { label: "Categories", href: to("/shop") },
          { label: category.name },
        ]}
      />
      <div className="container-page space-y-12 py-10">
        {products.length === 0 ? (
          <Reveal>
            <div className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border border-dashed bg-card p-8 text-center">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/10 blur-3xl"
              />
              <p className="relative font-semibold">
                Nothing in {category.name} right now
              </p>
              <p className="relative mt-1 text-sm text-muted-foreground">
                Check back soon, or browse everything we have in stock.
              </p>
              <Link
                href={to("/shop")}
                className={cn(
                  buttonVariants({ className: "relative mt-5" }),
                  sweep,
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  Browse the shop{" "}
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
            </div>
          </Reveal>
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-3">
              {stats.map(({ icon: Icon, label, node }, i) => (
                <Reveal key={label} delay={i * 0.06} y={14} className="h-full">
                  <Tilt3D className="rounded-2xl" max={5}>
                    <div className="relative flex h-full items-center gap-4 overflow-hidden rounded-2xl border bg-card p-4">
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -right-6 -top-6 size-20 rounded-full bg-primary/10 blur-2xl"
                      />
                      <span
                        className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"
                        style={{ transform: "translateZ(22px)" }}
                      >
                        <Icon className="size-5" />
                      </span>
                      <div className="relative">
                        <dd className="font-heading text-2xl font-extrabold tabular-nums">
                          {node}
                        </dd>
                        <dt className="text-xs text-muted-foreground">
                          {label}
                        </dt>
                      </div>
                    </div>
                  </Tilt3D>
                </Reveal>
              ))}
            </dl>

            {brands.length > 1 && (
              <Reveal y={12}>
                <section
                  aria-labelledby="cat-brands"
                  className="flex flex-wrap items-center gap-2"
                >
                  <h2
                    id="cat-brands"
                    className="flex items-center gap-1.5 text-sm font-semibold"
                  >
                    <Tags className="size-4 text-primary" aria-hidden="true" />{" "}
                    Brands here
                  </h2>
                  <ul className="flex flex-wrap gap-1.5">
                    {brands.map(([name, n]) => (
                      <li
                        key={name}
                        className="rounded-full border bg-card px-3 py-1 text-xs font-medium"
                      >
                        {name}{" "}
                        <span className="tabular-nums text-muted-foreground">
                          {n}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </Reveal>
            )}

            <BrandProducts products={products} />

            <Reveal y={18}>
              <section
                aria-labelledby="cat-why"
                className="grid gap-4 rounded-3xl border bg-muted/30 p-6 sm:grid-cols-3 sm:p-8"
              >
                <h2
                  id="cat-why"
                  className="text-xl font-extrabold tracking-tight sm:col-span-3"
                >
                  Shopping {category.name} with us
                </h2>
                {[
                  {
                    icon: ShieldCheck,
                    title: "Warranty explained",
                    text: "Warranty terms are shown on each product page, before you pay.",
                  },
                  {
                    icon: CircleCheck,
                    title: "Live price and stock",
                    text: "What you see is what is on the shelf right now.",
                  },
                  {
                    icon: Search,
                    title: "Not sure what to pick?",
                    text: "The phone finder and AI advisor can narrow the list for you.",
                  },
                ].map(({ icon: Icon, title, text }) => (
                  <div key={title} className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold">{title}</h3>
                      <p className="mt-0.5 text-sm leading-6 text-muted-foreground">
                        {text}
                      </p>
                    </div>
                  </div>
                ))}
                <div className="mt-2 flex flex-wrap gap-3 sm:col-span-3">
                  <Link
                    href={to("/finder")}
                    className={cn(buttonVariants(), sweep)}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                    />
                    <span className="relative flex items-center gap-2">
                      <Search className="size-4" aria-hidden="true" /> Phone
                      finder{" "}
                      <ArrowRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                    </span>
                  </Link>
                  <Link
                    href={to("/shop")}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "group/sh",
                    )}
                  >
                    <ShoppingBag className="size-4" aria-hidden="true" />
                    <span className="relative">
                      All products
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/sh:scale-x-100"
                      />
                    </span>
                  </Link>
                </div>
              </section>
            </Reveal>
          </>
        )}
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
