import { AccountPage } from "@/components/account/account-page";
import { OrdersClient } from "@/components/account/orders-client";

export const metadata = { title: "My orders", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="My orders" description="Track your orders and see past purchases.">
      <OrdersClient />
    </AccountPage>
  );
}
