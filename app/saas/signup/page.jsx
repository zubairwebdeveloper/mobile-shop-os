import { MarketingShell } from "@/components/saas/marketing-shell";
import { SignupForm } from "@/components/saas/signup-form";
import { requirePlatformHost } from "@/lib/auth/platform-session";
import { PLATFORM_ROOT_DOMAIN } from "@/lib/tenant/config";

export const metadata = { title: "Create your shop" };

export default async function SignupPage() {
  await requirePlatformHost();
  return (
    <MarketingShell>
      <SignupForm rootDomain={PLATFORM_ROOT_DOMAIN} />
    </MarketingShell>
  );
}
