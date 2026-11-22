import { AccountPage } from "@/components/account/account-page";
import { SupportClient } from "@/components/account/support-client";

export const metadata = { title: "Support tickets", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="Support tickets" description="Ask us anything. We reply here and notify you.">
      <SupportClient />
    </AccountPage>
  );
}
