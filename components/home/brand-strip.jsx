"use client";

import Link from "next/link";
import { Reveal } from "@/components/animations/reveal";
import { useBrands } from "@/providers/catalog-provider";
import { cn } from "@/lib/utils";

function BrandLink({ b }) {
  return (
    <Link
      href={`/brands/${b.slug}`}
      className="inline-flex h-12 items-center gap-2 rounded-xl border bg-card px-6 font-display text-base font-bold tracking-wide whitespace-nowrap text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {b.logo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.logo} alt="" className="size-6 rounded object-contain" referrerPolicy="no-referrer" />
      )}
      {b.name}
    </Link>
  );
}

// 6+ brands: dheere dheere chalti marquee (hover/focus par ruk jati hai, reduced motion mein wrap hoti hai). Kam brands: simple wrap.
export function BrandStrip() {
  const brands = useBrands();
  if (brands.length === 0) return null;
  const marquee = brands.length >= 6;
  return (
    <section className="container-page mt-16 sm:mt-20" aria-labelledby="brands-heading">
      <Reveal>
        <h2 id="brands-heading" className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Brands we carry
        </h2>
        {marquee ? (
          <div className="group/m relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)] motion-reduce:overflow-visible motion-reduce:[mask-image:none]">
            <ul className="flex w-max gap-3 motion-safe:animate-[marquee_40s_linear_infinite] motion-safe:group-focus-within/m:[animation-play-state:paused] motion-safe:group-hover/m:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:flex-wrap">
              {brands.map((b) => (
                <li key={b.slug}>
                  <BrandLink b={b} />
                </li>
              ))}
              {brands.map((b) => (
                <li key={`${b.slug}-dup`} aria-hidden="true" className="motion-reduce:hidden">
                  <span className="pointer-events-none">
                    <BrandLink b={b} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className={cn("flex flex-wrap items-center gap-3")}>
            {brands.map((b) => (
              <li key={b.slug}>
                <BrandLink b={b} />
              </li>
            ))}
          </ul>
        )}
      </Reveal>
    </section>
  );
}
