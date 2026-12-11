import { Tag } from "lucide-react";
import { CouponsClient } from "@/components/admin/content-clients";
import { AdminPageHeader, ReadOnlyNote } from "@/components/admin/page-header";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listCoupons } from "@/services/server/content-admin";

export const metadata = { title: "Coupons" };

export default async function Page() {
  await requireAdminPage("content.manage");
  const items = await listCoupons();
  const count = Array.isArray(items) ? items.length : 0;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Tag}
        title="Coupons"
        description="Discount codes customers enter at checkout. Turn a code off any time without deleting it."
        badge={<><b className="tabular-nums">{count}</b> coupon{count === 1 ? "" : "s"}</>}
        editable={isAdminConfigured}
      />
      {!isAdminConfigured && <ReadOnlyNote>Firebase Admin is not configured, so this section is empty and read-only.</ReadOnlyNote>}
      <CouponsClient items={items} editable={isAdminConfigured} />
    </div>
  );
}
