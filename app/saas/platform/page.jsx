import { PlatformClient } from "@/components/saas/platform-client";
import { requirePlatformPage } from "@/lib/auth/platform-session";
import { PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";
import { platformOverview } from "@/services/server/platform-data";

export const metadata = { title: "Platform", robots: { index: false } };

export default async function PlatformPage() {
  const admin = await requirePlatformPage();
  const { totals, shops } = await platformOverview();
  return <PlatformClient admin={admin} totals={totals} shops={shops} rootDomain={PLATFORM_ROOT_DOMAIN} />;
}
