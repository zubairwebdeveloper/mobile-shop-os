import { AccountPage } from "@/components/account/account-page";
import { WarrantyClient } from "@/components/account/warranty-client";

export const metadata = { title: "Warranty portal", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="Warranty portal" description="Check the warranty status of every device you bought from us.">
      <WarrantyClient />
    </AccountPage>
  );
}
