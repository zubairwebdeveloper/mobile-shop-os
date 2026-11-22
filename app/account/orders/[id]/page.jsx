import { Suspense } from "react";
import { AccountPage } from "@/components/account/account-page";
import { OrderDetailClient } from "@/components/account/order-detail-client";

export const metadata = { title: "Order tracking", robots: { index: false } };

async function Detail({ params }) {
  const { id } = await params;
  return <OrderDetailClient orderId={id} />;
}

export default function Page({ params }) {
  return (
    <AccountPage title="Order tracking" description="Follow your order from confirmation to delivery.">
      <Suspense fallback={<div className="h-40" aria-busy="true" />}>
        <Detail params={params} />
      </Suspense>
    </AccountPage>
  );
}
