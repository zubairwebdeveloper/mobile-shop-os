import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Navbar } from "@/components/layout/navbar";
import { ScrollProgress } from "@/components/layout/scroll-progress";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { Footer } from "@/components/layout/footer";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { AssistantWidget } from "@/components/ai/assistant-widget";
import { isAiConfigured } from "@/lib/ai/config";
import { CatalogProvider } from "@/providers/catalog-provider";
import { getCatalogProducts } from "@/services/server/catalog";
import { getCategoryList } from "@/services/server/categories";
import { getBrandList } from "@/services/server/brands";

// Shared public shell used by (store) and account routes. No auth / redirects here.
// Products server par ek baar load hote hain aur client components ko context se milte hain.
export async function StoreShell({ children }) {
  const [products, categories, brands] = await Promise.all([getCatalogProducts(), getCategoryList(), getBrandList()]);
  return (
    <CatalogProvider products={products} categories={categories} brands={brands}>
      <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <ScrollProgress />
        <AnnouncementBar />
        <Navbar />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        {/* Right side par: AI button ho to WhatsApp uske upar, warna neeche */}
        <WhatsAppButton className={isAiConfigured() ? "right-4 bottom-36 md:bottom-20" : "right-4 bottom-20 md:bottom-4"} />
        <MobileTabBar />
        {isAiConfigured() && <AssistantWidget />}
      </div>
    </CatalogProvider>
  );
}
