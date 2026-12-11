import Link from "next/link";
import { AlertTriangle, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { PostCard } from "@/components/blog/post-card";
import { Reveal } from "@/components/animations/reveal";
import { buttonVariants } from "@/components/ui/button";
import { getSitePosts } from "@/services/server/content";

export const metadata = {
  title: "Blog",
  description: "Smartphone buying guides, care tips and tech news.",
};

export default async function BlogPage() {
  // Posts load na ho to poora page crash hone ke bajaye saaf message dikhao.
  let posts = [];
  let loadFailed = false;
  try {
    const result = await getSitePosts();
    posts = Array.isArray(result) ? result : [];
  } catch (err) {
    console.error("Could not load blog posts", err);
    loadFailed = true;
  }

  return (
    <>
      <PageHeader
        title="Technology blog"
        description="Guides and tips to help you buy, use and care for your devices."
        crumbs={[{ label: "Blog" }]}
      />
      <div className="container-page py-10">
        {loadFailed ? (
          <p
            role="alert"
            className="mx-auto flex max-w-xl items-start gap-2 rounded-2xl border border-destructive/40 bg-destructive/5 p-5 text-sm text-destructive"
          >
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            Could not load the articles. Please refresh the page to try again.
          </p>
        ) : posts.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-dashed p-8 text-center">
            <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="size-5" aria-hidden="true" />
            </span>
            <p className="font-semibold">No articles yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              We are writing our first guides. Meanwhile, see what is new in the
              shop.
            </p>
            <Link
              href="/shop"
              className={buttonVariants({ className: "mt-5" })}
            >
              Browse the shop
            </Link>
          </div>
        ) : (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <li key={post.slug} className="min-w-0">
                <Reveal y={16}>
                  <PostCard post={post} />
                </Reveal>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
