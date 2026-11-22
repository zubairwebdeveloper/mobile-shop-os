import { PostsClient } from "@/components/admin/content-clients";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listPosts } from "@/services/server/content-admin";

export const metadata = { title: "Blog" };

export default async function Page() {
  await requireAdminPage("content.manage");
  const items = await listPosts();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Blog</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <PostsClient items={items} editable={isAdminConfigured} />
    </div>
  );
}
