"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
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
    // currentId khali ho to list mein "undefined" na likha jaye.
    if (!currentId) return;
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify(
          [currentId, ...prev.filter((id) => id !== currentId)].slice(0, MAX),
        ),
      );
    } catch {
      /* storage blocked: feature bas nahi chalta */
    }
  }, [currentId]);

  // Customer apni history khud saaf kar sakta hai (shared phone ya privacy ke liye). Is product ko dobara save karte hain.
  function clear() {
    setIds([]);
    try {
      localStorage.setItem(KEY, JSON.stringify(currentId ? [currentId] : []));
    } catch {
      /* storage blocked */
    }
  }

  const items = ids
    .map((id) => (products ?? []).find((p) => p.id === id))
    .filter(Boolean)
    .slice(0, 4);
  if (items.length === 0) return null;
  return (
    <section className="mt-24" aria-labelledby="recent-heading">
      <SectionHeading
        id="recent-heading"
        eyebrow="Pick up where you left off"
        title="Recently viewed"
      />
      <div className="mb-3 flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={clear}>
          <X className="size-4" aria-hidden="true" /> Clear history
        </Button>
      </div>
      <ProductGrid products={items} columns="lg:grid-cols-4" />
    </section>
  );
}
