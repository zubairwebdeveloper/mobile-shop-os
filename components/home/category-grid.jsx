"use client";

import Link from "next/link";
import { ArrowUpRight, BatteryCharging, Camera, Gamepad2, Headphones, Laptop, Package, Smartphone, Tablet, Watch, Zap } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <section className="container-page mt-24" aria-labelledby="categories-heading">
      <Reveal>
        <div className="mb-10 max-w-2xl">
          <p className="font-display text-sm font-semibold tracking-widest text-primary uppercase">Browse</p>
          <h2 id="categories-heading" className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Shop by category
          </h2>
          <p className="mt-3 text-muted-foreground">Find exactly what you need, organised for quick browsing.</p>
        </div>
      </Reveal>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map(({ slug, name, text, icon }, i) => {
          const Icon = ICONS[icon] ?? ICONS[LEGACY[slug]] ?? Package;
          const n = count(slug);
          return (
            <Reveal key={slug} delay={(i % 3) * 0.07} y={16}>
              <Link href={`/categories/${slug}`} className="group block rounded-2xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
                <Card className="h-full gap-4 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-glow">
                  <CardHeader>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="grid size-12 place-items-center rounded-xl bg-brand-dark text-white transition-colors group-hover:bg-primary dark:bg-secondary">
                        <Icon className="size-6" />
                      </span>
                      <ArrowUpRight className="size-5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                    </div>
                    <CardTitle>{name}</CardTitle>
                    <CardDescription>{n} {n === 1 ? "product" : "products"} · {text}</CardDescription>
                  </CardHeader>
                  <CardContent />
                </Card>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
