import { Suspense } from "react";
import { notFound } from "next/navigation";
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

export default function ShopPage({ params }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Loading...</p>}>
      <Content params={params} />
    </Suspense>
  );
}
