import { AccountPage } from "@/components/account/account-page";
import { DashboardClient } from "@/components/account/dashboard-client";

export const metadata = { title: "Overview", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="Overview" description="Your orders, tickets and alerts at a glance.">
      <DashboardClient />
    </AccountPage>
  );
}
