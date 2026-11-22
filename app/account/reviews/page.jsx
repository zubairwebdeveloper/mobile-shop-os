import { AccountPage } from "@/components/account/account-page";
import { ReviewsClient } from "@/components/account/reviews-client";

export const metadata = { title: "My reviews", robots: { index: false } };

export default function Page() {
  return (
    <AccountPage title="My reviews" description="Review products you bought and manage your reviews.">
      <ReviewsClient />
    </AccountPage>
  );
}
