import { redirect } from "next/navigation";
import { MarketingShell } from "@/components/saas/marketing-shell";
import { PlatformLoginForm } from "@/components/saas/platform-login-form";
import { getPlatformSession, requirePlatformHost } from "@/lib/auth/platform-session";

export const metadata = { title: "Platform sign in", robots: { index: false } };

export default async function PlatformLoginPage() {
  await requirePlatformHost();
  if (await getPlatformSession()) redirect("/platform");
  return (
    <MarketingShell>
      <PlatformLoginForm />
    </MarketingShell>
  );
}
