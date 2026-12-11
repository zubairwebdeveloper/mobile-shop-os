import { Reveal } from "@/components/animations/reveal";
import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/shared/section-heading";

export function ProductSection({
  id,
  eyebrow,
  title,
  description,
  href,
  products = [],
  limit = 4,
}) {
  const items = products.slice(0, limit);
  if (items.length === 0) return null; // khali section ki heading akeli nahi dikhegi

  return (
    <section className="container-page mt-16 sm:mt-20" aria-labelledby={id}>
      <Reveal>
        <SectionHeading
          id={id}
          eyebrow={eyebrow}
          title={title}
          description={description}
          href={href}
        />
      </Reveal>
      <Reveal delay={0.08} y={16}>
        <ProductGrid products={items} columns="lg:grid-cols-4" />
      </Reveal>
    </section>
  );
}
