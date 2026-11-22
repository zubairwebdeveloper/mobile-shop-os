"use client";

import { useEffect, useState } from "react";
import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/shared/section-heading";
import { useCatalogProducts } from "@/providers/catalog-provider";

const KEY = "zm_recent";
const MAX = 8;
const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

// Customer ne jo products dekhe (sirf is browser mein). Is product ko list mein save karta hai, baaqi dikhata hai.
export function RecentlyViewed({ currentId }) {
  const products = useCatalogProducts();
  const [ids, setIds] = useState([]);

  useEffect(() => {
    const prev = read();
    setIds(prev.filter((id) => id !== currentId));
    try {
      localStorage.setItem(KEY, JSON.stringify([currentId, ...prev.filter((id) => id !== currentId)].slice(0, MAX)));
    } catch {
      /* storage blocked: feature bas nahi chalta */
    }
  }, [currentId]);

  const items = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 4);
  if (items.length === 0) return null;
  return (
    <section className="mt-24" aria-labelledby="recent-heading">
      <SectionHeading id="recent-heading" eyebrow="Pick up where you left off" title="Recently viewed" />
      <ProductGrid products={items} columns="lg:grid-cols-4" />
    </section>
  );
}
