import { AccountPage } from "@/components/account/account-page";
import { ProfileClient } from "@/components/account/profile-client";

export const metadata = { title: "Profile settings", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="Profile settings" description="Your details and notification preferences.">
      <ProfileClient />
    </AccountPage>
  );
}
