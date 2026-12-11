import { HelpCircle } from "lucide-react";
import { FaqsClient } from "@/components/admin/content-clients";
import { AdminPageHeader, ReadOnlyNote } from "@/components/admin/page-header";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listFaqs } from "@/services/server/content-admin";

export const metadata = { title: "FAQs" };

export default async function Page() {
  await requireAdminPage("content.manage");
  const items = await listFaqs();
  const count = Array.isArray(items) ? items.length : 0;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={HelpCircle}
        title="FAQs"
        description="Questions and answers shown on the store's FAQ page."
        badge={<><b className="tabular-nums">{count}</b> FAQ{count === 1 ? "" : "s"}</>}
        editable={isAdminConfigured}
      />
      {!isAdminConfigured && <ReadOnlyNote>Firebase Admin is not configured, so this section is empty and read-only.</ReadOnlyNote>}
      <FaqsClient items={items} editable={isAdminConfigured} />
    </div>
  );
}
