import { TrackClient } from "@/components/track/track-client";
import { PageHeader } from "@/components/shared/page-header";

export const metadata = { title: "Track your order", description: "Check the status of your order with your order number and phone." };

export default function TrackPage() {
  return (
    <>
      <PageHeader title="Track your order" description="Enter your order number and the phone number you used at checkout." crumbs={[{ label: "Track order" }]} />
      <div className="container-page max-w-2xl py-10">
        <TrackClient />
      </div>
    </>
  );
}
