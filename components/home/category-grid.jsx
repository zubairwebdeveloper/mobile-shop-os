"use client";

import Link from "next/link";
import { ArrowUpRight, BatteryCharging, Camera, Gamepad2, Headphones, Laptop, Package, Smartphone, Tablet, Watch, Zap } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { useCatalogProducts, useCategories } from "@/providers/catalog-provider";

const ICONS = { smartphone: Smartphone, tablet: Tablet, watch: Watch, headphones: Headphones, zap: Zap, battery: BatteryCharging, package: Package, laptop: Laptop, camera: Camera, gamepad: Gamepad2 };
const LEGACY = { smartphones: "smartphone", tablets: "tablet", smartwatches: "watch", audio: "headphones", chargers: "zap", "power-banks": "battery" };

// Sirf wahi categories jin mein shop ke apne products hain (har shop ki apni list, product count ke saath).
export function CategoryGrid() {
  const categories = useCategories();
  const products = useCatalogProducts();
  if (categories.length === 0) return null;
  const count = (slug) => products.filter((p) => p.category === slug).length;

  return (
    <section className="container-page mt-12 sm:mt-16" aria-labelledby="categories-heading">
      <Reveal>
        <h2 id="categories-heading" className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Shop by category
        </h2>
      </Reveal>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {categories.map(({ slug, name, icon }, i) => {
          const Icon = ICONS[icon] ?? ICONS[LEGACY[slug]] ?? Package;
          const n = count(slug);
          return (
            <li key={slug}>
              <Reveal delay={(i % 3) * 0.06} y={14}>
                <Link
                  href={`/categories/${slug}`}
                  className="group relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:gap-4 sm:p-5"
                >
                  <span aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-primary/0 blur-2xl transition-colors duration-500 group-hover:bg-primary/20" />
                  <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:size-12">
                    <Icon className="size-5 sm:size-6" />
                  </span>
                  <span className="relative min-w-0 flex-1">
                    <span className="block truncate font-heading text-[15px] font-bold sm:text-base">{name}</span>
                    <span className="block text-xs text-muted-foreground">{n} {n === 1 ? "product" : "products"}</span>
                  </span>
                  <ArrowUpRight className="relative hidden size-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary sm:block" />
                </Link>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
