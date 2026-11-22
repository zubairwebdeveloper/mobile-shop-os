import { PageHeader } from "@/components/shared/page-header";
import { PostCard } from "@/components/blog/post-card";
import { getSitePosts } from "@/services/server/content";

export const metadata = {
  title: "Blog",
  description: "Smartphone buying guides, care tips and tech news.",
};

export default async function BlogPage() {
  const posts = await getSitePosts();
  return (
    <>
      <PageHeader
        title="Technology blog"
        description="Guides and tips to help you buy, use and care for your devices."
        crumbs={[{ label: "Blog" }]}
      />
      <div className="container-page grid gap-5 py-10 md:grid-cols-2 lg:grid-cols-3">
        {posts.length === 0 && <p className="text-muted-foreground md:col-span-2 lg:col-span-3">No articles yet. Please check back soon.</p>}
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} />
        ))}
      </div>
    </>
  );
}
