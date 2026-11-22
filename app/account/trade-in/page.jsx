import { AccountPage } from "@/components/account/account-page";
import { TradeInClient } from "@/components/account/tradein-client";

export const metadata = { title: "Trade-in", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="Trade-in" description="Get an offer for your old phone.">
      <TradeInClient />
    </AccountPage>
  );
}
