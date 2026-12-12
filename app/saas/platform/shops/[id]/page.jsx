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

// Stagger ke saath ek ke baad ek shimmer: shop page ki asli shakal (back link, naam + badge,
// 4 stats, do bade cards). Blank "Loading..." nahi.
const d = (i) => ({ animationDelay: `${i * 90}ms` });

function ShopSkeleton() {
  return (
    <main
      className="mx-auto max-w-4xl space-y-6 px-4 py-8"
      role="status"
      aria-busy="true"
      aria-label="Loading shop"
    >
      <span className="sr-only">Loading shop details</span>
      <Skeleton className="h-4 w-24" style={d(0)} />
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="size-12 rounded-2xl" style={d(1)} />
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" style={d(1)} />
          <Skeleton className="h-3 w-40" style={d(2)} />
        </div>
        <Skeleton className="ml-auto h-6 w-16 rounded-full" style={d(2)} />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" style={d(i + 3)} />
        ))}
      </div>
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            className="h-9 w-24 rounded-full"
            style={d(i + 7)}
          />
        ))}
      </div>
      <Skeleton className="h-64 rounded-xl" style={d(10)} />
      <Skeleton className="h-48 rounded-xl" style={d(11)} />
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
