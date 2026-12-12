import Link from "next/link";
import { Suspense, cache } from "react";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Search,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { PostCard } from "@/components/blog/post-card";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { ShareBar } from "@/components/blog/share-bar";
import { Reveal } from "@/components/animations/reveal";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { formatDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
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
// Saath mein list mein pichla/agla article (jo post ke qareeb hai) bhi nikalte hain.
async function relatedPosts(post) {
  try {
    const all = await getSitePosts();
    const list = Array.isArray(all) ? all : [];
    const others = list.filter((p) => p.slug !== post.slug);
    const same = others.filter((p) => p.category === post.category);
    const at = list.findIndex((p) => p.slug === post.slug);
    return {
      related: [
        ...same,
        ...others.filter((p) => p.category !== post.category),
      ].slice(0, 3),
      prev: at > 0 ? list[at - 1] : null,
      next: at >= 0 && at < list.length - 1 ? list[at + 1] : null,
    };
  } catch {
    return { related: [], prev: null, next: null };
  }
}

// readTime na ho to body ke lafzon se andaza (200 lafz/minute).
function minutes(post, body) {
  if (post.readTime) return post.readTime;
  const words = body.join(" ").split(/\s+/).filter(Boolean).length;
  return words ? Math.max(1, Math.round(words / 200)) : null;
}

async function BlogPostContent({ params }) {
  const { slug } = await params;
  const post = await loadPost(slug);
  if (!post) notFound();

  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  const body = Array.isArray(post.body) ? post.body : [];
  const { related, prev, next } = await relatedPosts(post);
  const read = minutes(post, body);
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
        crumbs={[
          { label: "Blog", href: to("/blog") },
          { label: post.category },
        ]}
      >
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Badge variant="secondary">{post.category}</Badge>
          <span>{formatDate(post.date)}</span>
          {read && (
            <span className="flex items-center gap-1">
              <Clock className="size-4" aria-hidden="true" /> {read} min read
            </span>
          )}
        </div>
      </PageHeader>

      <article className="container-page max-w-3xl py-10">
        <Reveal>
          <p className="border-l-4 border-primary/60 pl-4 text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {post.excerpt}
          </p>
        </Reveal>

        <ShareBar title={post.title} className="mt-6" />

        <div className="mt-8 space-y-5 text-base leading-8 sm:text-[17px]">
          {body.map((para, i) => (
            <p
              key={i}
              className={cn(
                "break-words",
                i === 0 &&
                  "first-letter:float-left first-letter:mr-3 first-letter:font-heading first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.85] first-letter:text-primary",
              )}
            >
              {para}
            </p>
          ))}
        </div>

        {/* Article ke neeche */}
        <div className="mt-10 space-y-6 border-t pt-6">
          <ShareBar title={post.title} />
          <Link
            href={to("/blog")}
            className="group/back inline-flex items-center gap-2 text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft
              className="size-4 transition-transform duration-300 group-hover/back:-translate-x-1"
              aria-hidden="true"
            />
            <span className="relative">
              Back to all articles
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/back:scale-x-100"
              />
            </span>
          </Link>

          {(prev || next) && (
            <nav
              aria-label="More articles"
              className="grid gap-3 sm:grid-cols-2"
            >
              {prev ? (
                <Link
                  href={to(`/blog/${prev.slug}`)}
                  className="group/p rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md motion-reduce:hover:translate-y-0"
                >
                  <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                    <ArrowLeft
                      className="size-3.5 transition-transform group-hover/p:-translate-x-1"
                      aria-hidden="true"
                    />{" "}
                    Previous
                  </span>
                  <span className="mt-1 line-clamp-2 block font-semibold">
                    {prev.title}
                  </span>
                </Link>
              ) : (
                <span aria-hidden className="hidden sm:block" />
              )}
              {next && (
                <Link
                  href={to(`/blog/${next.slug}`)}
                  className="group/n rounded-xl border bg-card p-4 text-right transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md motion-reduce:hover:translate-y-0"
                >
                  <span className="flex items-center justify-end gap-1 text-xs font-semibold text-muted-foreground">
                    Next{" "}
                    <ArrowRight
                      className="size-3.5 transition-transform group-hover/n:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-1 line-clamp-2 block font-semibold">
                    {next.title}
                  </span>
                </Link>
              )}
            </nav>
          )}
        </div>

        {/* Shop ki taraf */}
        <Reveal y={16}>
          <aside
            aria-labelledby="blog-cta-heading"
            className="relative mt-10 overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-card to-card p-6"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/15 blur-3xl"
            />
            <h2
              id="blog-cta-heading"
              className="relative flex items-center gap-2 text-lg font-extrabold"
            >
              <Sparkles className="size-5 text-primary" aria-hidden="true" />{" "}
              Ready to pick a phone?
            </h2>
            <p className="relative mt-1 text-sm text-muted-foreground">
              Browse what is in stock, or let the phone finder narrow it down
              for you.
            </p>
            <div className="relative mt-4 flex flex-wrap gap-3">
              <Link
                href={to("/shop")}
                className={cn(
                  buttonVariants(),
                  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95",
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  <ShoppingBag className="size-4" aria-hidden="true" /> Browse
                  the shop
                </span>
              </Link>
              <Link
                href={to("/finder")}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "group/fd",
                )}
              >
                <Search className="size-4" aria-hidden="true" />
                <span className="relative">
                  Phone finder
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/fd:scale-x-100"
                  />
                </span>
              </Link>
            </div>
          </aside>
        </Reveal>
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
