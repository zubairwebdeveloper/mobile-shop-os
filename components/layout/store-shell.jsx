import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { FloatingDock } from "@/components/layout/floating-dock";
import { isAiConfigured } from "@/lib/ai/config";
import { CatalogProvider } from "@/providers/catalog-provider";
import { getCatalogProducts } from "@/services/server/catalog";
import { getCategoryList } from "@/services/server/categories";
import { getBrandList } from "@/services/server/brands";

// Shared public shell used by (store) and account routes. No auth / redirects here.
// Products server par ek baar load hote hain aur client components ko context se milte hain.
export async function StoreShell({ children }) {
  const [products, categories, brands] = await Promise.all([
    getCatalogProducts(),
    getCategoryList(),
    getBrandList(),
  ]);
  const aiConfigured = isAiConfigured();

  return (
    <CatalogProvider
      products={products}
      categories={categories}
      brands={brands}
    >
      {/*
        overflow-x-clip (NOT overflow-hidden): hidden/auto banata hai ek scroll container,
        jo andar ke `sticky` Navbar ko tod deta hai. clip side-overflow rokta hai bina sticky tode.
        Neeche padding = tab bar (4rem) + iPhone ka safe-area inset, taake aakhri content na chhupe.
      */}
      <div className="flex min-h-dvh flex-col overflow-x-clip pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <AnnouncementBar />
        <Navbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 focus:outline-none"
        >
          {children}
        </main>
        <Footer />
        {/* Floating cluster — WhatsApp, store extras (back-to-top + shortcuts), AI assistant —
            lives in its own client component so this shell can stay server-only. */}
        <FloatingDock aiConfigured={aiConfigured} />
        <MobileTabBar />
      </div>
    </CatalogProvider>
  );
}
