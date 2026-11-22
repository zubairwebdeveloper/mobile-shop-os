import { AccountPage } from "@/components/account/account-page";
import { RepairsClient } from "@/components/account/repairs-client";

export const metadata = { title: "Repair booking", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="Repair booking" description="Book a repair and track its progress.">
      <RepairsClient />
    </AccountPage>
  );
}
