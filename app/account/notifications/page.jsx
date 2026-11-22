import { AccountPage } from "@/components/account/account-page";
import { NotificationsClient } from "@/components/account/notifications-client";

export const metadata = { title: "Notifications", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="Notifications" description="Updates about your orders, repairs and tickets.">
      <NotificationsClient />
    </AccountPage>
  );
}
