import { ReviewsAdminClient } from "@/components/admin/reviews-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAllReviews } from "@/services/server/support-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Reviews" };

export default async function Page() {
  await requireAdminPage("reviews.moderate");
  const data = await listAllReviews();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Reviews</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <ReviewsAdminClient reviews={data} editable={isAdminConfigured} />
    </div>
  );
}
