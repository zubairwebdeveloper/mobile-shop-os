import { Newspaper } from "lucide-react";
import { PostsClient } from "@/components/admin/content-clients";
import { AdminPageHeader, ReadOnlyNote } from "@/components/admin/page-header";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listPosts } from "@/services/server/content-admin";

export const metadata = { title: "Blog" };

export default async function Page() {
  await requireAdminPage("content.manage");
  const items = await listPosts();
  const count = Array.isArray(items) ? items.length : 0;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Newspaper}
        title="Blog"
        description="Posts shown on the store's blog and home page."
        badge={<><b className="tabular-nums">{count}</b> post{count === 1 ? "" : "s"}</>}
        editable={isAdminConfigured}
      />
      {!isAdminConfigured && <ReadOnlyNote>Firebase Admin is not configured, so this section is empty and read-only.</ReadOnlyNote>}
      <PostsClient items={items} editable={isAdminConfigured} />
    </div>
  );
}
