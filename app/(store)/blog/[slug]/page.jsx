import Link from "next/link";
import { Suspense, cache } from "react";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { ArrowLeft, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { PostCard } from "@/components/blog/post-card";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { formatDate } from "@/lib/utils/format";
import { getSitePost, getSitePosts } from "@/services/server/content";

// Metadata aur page dono ek hi post mangte hain: cache() se ek request mein sirf ek baar fetch hota hai.
const loadPost = cache((slug) => getSitePost(slug));

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) return { title: "Article not found" };
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.date ? new Date(post.date).toISOString() : undefined,
    },
  };
}

// Isi category ke aur articles pehle, phir baqi, kul 3 tak. Fail ho to page nahi toota, bas section chhup jata hai.
async function relatedPosts(post) {
  try {
    const all = await getSitePosts();
    const others = (Array.isArray(all) ? all : []).filter(
      (p) => p.slug !== post.slug,
    );
    const same = others.filter((p) => p.category === post.category);
    return [
      ...same,
      ...others.filter((p) => p.category !== post.category),
    ].slice(0, 3);
  } catch {
    return [];
  }
}

async function BlogPostContent({ params }) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) notFound();

  const body = Array.isArray(post.body) ? post.body : [];
  const related = await relatedPosts(post);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    articleSection: post.category,
    datePublished: post.date ? new Date(post.date).toISOString() : undefined,
  };

  return (
    <>
      <ReadingProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PageHeader
        title={post.title}
        crumbs={[{ label: "Blog", href: "/blog" }, { label: post.category }]}
      >
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Badge variant="secondary">{post.category}</Badge>
          <span>{formatDate(post.date)}</span>
          {post.readTime && (
            <span className="flex items-center gap-1">
              <Clock className="size-4" aria-hidden="true" /> {post.readTime}{" "}
              min read
            </span>
          )}
        </div>
      </PageHeader>
      <article className="container-page max-w-3xl py-10">
        <p className="text-lg text-muted-foreground">{post.excerpt}</p>
        <div className="mt-6 space-y-5 text-base leading-relaxed">
          {body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        <Link
          href="/blog"
          className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to all
          articles
        </Link>
      </article>

      {related.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="container-page border-t py-10"
        >
          <h2 id="related-heading" className="mb-5 text-xl font-extrabold">
            Keep reading
          </h2>
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <li key={p.slug} className="min-w-0">
                <PostCard post={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

// params ko Suspense ke andar resolve karte hain taake navigation instant rahe (Next 16 instant shell).
export default function BlogPostPage({ params }) {
  return (
    <Suspense fallback={<PageSkeleton variant="grid" />}>
      <BlogPostContent params={params} />
    </Suspense>
  );
}
