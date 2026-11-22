import { AccountPage } from "@/components/account/account-page";
import { WishlistClient } from "@/components/wishlist/wishlist-client";

export const metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <AccountPage title="My wishlist" description="Products you saved. Signed-in wishlists sync across your devices." gate={false}>
      <WishlistClient />
    </AccountPage>
  );
}
