"use client";

import { createContext, useContext, useMemo } from "react";
import { deriveBrands, deriveCategories } from "@/lib/catalog/taxonomy";
import { getAllProducts } from "@/services/catalog";

// Server se aayi hui product list (Firestore ya mock). Provider ke bagair mock list milti hai
// (e.g. not-found page), isliye clients kabhi toot te nahi.
const CatalogContext = createContext(null);
const CategoriesContext = createContext(null);

export function CatalogProvider({ products, categories = null, children }) {
  return (
    <CatalogContext.Provider value={products}>
      <CategoriesContext.Provider value={categories}>{children}</CategoriesContext.Provider>
    </CatalogContext.Provider>
  );
}

// Brands/categories shop ke apne products se nikalte hain (koi fixed mock list nahi).
export function useBrands() {
  const products = useCatalogProducts();
  return useMemo(() => deriveBrands(products), [products]);
}
export function useCategories() {
  const products = useCatalogProducts();
  const stored = useContext(CategoriesContext);
  return useMemo(() => deriveCategories(products, stored), [products, stored]);
}

export function useCatalogProducts() {
  return useContext(CatalogContext) ?? getAllProducts();
}
