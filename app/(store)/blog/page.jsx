import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Lightbulb,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { BlogList } from "@/components/blog/blog-list";
import { Reveal } from "@/components/animations/reveal";
import { buttonVariants } from "@/components/ui/button";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";
import { getSitePosts } from "@/services/server/content";

export const metadata = {
  title: "Blog",
  description: "Smartphone buying guides, care tips and tech news.",
};

const TOPICS = [
  {
    icon: Smartphone,
    title: "Buying guides",
    text: "How to read specs, compare models and pick a phone that fits your budget.",
  },
  {
    icon: ShieldCheck,
    title: "Care and warranty",
    text: "Simple habits that keep a phone healthy, and what a warranty really covers.",
  },
  {
    icon: Lightbulb,
    title: "Tips and tricks",
    text: "Battery, storage and camera tips you can use the same day.",
  },
];

const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function BlogPage() {
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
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
      <div className="container-page space-y-14 py-10">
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
          <Reveal>
            <div className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border border-dashed bg-card p-8 text-center">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/10 blur-3xl"
              />
              <span className="relative mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <BookOpen className="size-5" aria-hidden="true" />
              </span>
              <p className="relative font-semibold">No articles yet</p>
              <p className="relative mt-1 text-sm text-muted-foreground">
                We are writing our first guides. Meanwhile, see what is new in
                the shop.
              </p>
              <Link
                href={to("/shop")}
                className={cn(
                  buttonVariants({ className: "relative mt-5" }),
                  sweep,
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  Browse the shop{" "}
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
            </div>
          </Reveal>
        ) : (
          <BlogList posts={posts} />
        )}

        {/* Hum kis par likhte hain */}
        <section aria-labelledby="topics-heading">
          <Reveal>
            <h2
              id="topics-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              What we write about
            </h2>
            <p className="mt-1 text-muted-foreground">
              Plain language, no jargon, written for people buying a phone.
            </p>
          </Reveal>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {TOPICS.map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <Reveal delay={i * 0.07} y={18} className="h-full">
                  <div className="group h-full rounded-2xl border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg motion-reduce:hover:translate-y-0">
                    <span className="mb-3 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="font-bold">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {text}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        {/* Shop ki taraf */}
        <Reveal y={20}>
          <section
            aria-labelledby="blog-cta"
            className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/15 blur-3xl"
            />
            <h2
              id="blog-cta"
              className="relative text-2xl font-extrabold tracking-tight"
            >
              Done reading? Pick your phone.
            </h2>
            <p className="relative mt-1 text-muted-foreground">
              Browse the shop, or tell the phone finder your budget and let it
              narrow things down.
            </p>
            <div className="relative mt-5 flex flex-wrap gap-3">
              <Link
                href={to("/shop")}
                className={cn(buttonVariants({ size: "lg" }), sweep)}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  <ShoppingBag className="size-4" aria-hidden="true" /> Browse
                  the shop{" "}
                  <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
              <Link
                href={to("/finder")}
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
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
          </section>
        </Reveal>
      </div>
    </>
  );
}
