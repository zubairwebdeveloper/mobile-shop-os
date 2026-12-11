import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { ShopDetailClient } from "@/components/saas/shop-detail-client";
import { requirePlatformPage } from "@/lib/auth/platform-session";
import { PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import { getTenantDetail } from "@/services/server/platform-data";

export const metadata = { title: "Shop", robots: { index: false } };

async function Content({ params }) {
  await requirePlatformPage();
  const { id } = await params;
  const detail = await getTenantDetail(id);
  if (!detail) notFound();
  return <ShopDetailClient detail={detail} rootDomain={PLATFORM_ROOT_DOMAIN} />;
}

// Data aane tak shop page ki shakal ka shimmer skeleton (blank "Loading..." nahi).
function ShopSkeleton() {
  return (
    <main
      className="mx-auto max-w-4xl space-y-6 px-4 py-8"
      role="status"
      aria-label="Loading shop"
    >
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-48 rounded-xl" />
    </main>
  );
}

export default function ShopPage({ params }) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
