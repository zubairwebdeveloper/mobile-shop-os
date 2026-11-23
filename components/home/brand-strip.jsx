"use client";

import Link from "next/link";
import { Reveal } from "@/components/animations/reveal";
import { useBrands } from "@/providers/catalog-provider";

export function BrandStrip() {
  const brands = useBrands();
  if (brands.length === 0) return null;
  return (
    <section className="container-page mt-20" aria-labelledby="brands-heading">
      <Reveal>
        <h2 id="brands-heading" className="mb-6 text-center font-display text-sm font-semibold tracking-widest text-muted-foreground uppercase">
          Brands we carry
        </h2>
        <ul className="flex flex-wrap items-center justify-center gap-3">
          {brands.map((b) => (
            <li key={b.slug}>
              <Link
                href={`/brands/${b.slug}`}
                className="inline-flex h-12 items-center gap-2 rounded-xl border bg-card px-6 font-display text-base font-bold tracking-wide text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:text-foreground hover:shadow-soft focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {b.logo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.logo} alt="" className="size-6 rounded object-contain" referrerPolicy="no-referrer" />
                )}
                {b.name}
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
