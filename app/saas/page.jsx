import { LandingHero } from "@/components/saas/landing-hero";
import { Faq, Features, FinalCta, HowItWorks, Pricing } from "@/components/saas/landing-sections";
import { MarketingShell } from "@/components/saas/marketing-shell";
import { requirePlatformHost } from "@/lib/auth/platform-session";
import { TRIAL_DAYS } from "@/lib/saas/plans";

export const metadata = { title: "Zubair Shop Cloud - your mobile shop online" };

export default async function SaasHome() {
  await requirePlatformHost();
  return (
    <MarketingShell>
      <LandingHero trialDays={TRIAL_DAYS} />
      <Features />
      <HowItWorks />
      <Pricing />
      <Faq />
      <FinalCta />
    </MarketingShell>
  );
}
