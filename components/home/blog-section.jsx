import { Reveal } from "@/components/animations/reveal";
import { PostCard } from "@/components/blog/post-card";
import { SectionHeading } from "@/components/shared/section-heading";
import { getSitePosts } from "@/services/server/content";

export async function BlogSection() {
  const posts = (await getSitePosts()).slice(0, 3);
  if (posts.length === 0) return null;
  return (
    <section className="container-page mt-24" aria-labelledby="blog-heading">
      <Reveal>
        <SectionHeading
          id="blog-heading"
          eyebrow="Technology blog"
          title="Guides, tips and tech news"
          href="/blog"
          linkLabel="All articles"
        />
      </Reveal>

      {/* Mobile: swipeable snap row. md and up: 3-column grid. CSS only, so this stays a server component. */}
      <ul
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:none] md:grid md:snap-none md:grid-cols-3 md:gap-5 md:overflow-visible md:pb-0"
        aria-label="Latest articles"
      >
        {posts.map((post, i) => (
          <li
            key={post.slug}
            className="w-[82%] shrink-0 snap-start sm:w-[60%] md:w-auto md:shrink"
          >
            <Reveal delay={i * 0.07} y={16}>
              {/* 3D hover lives on an inner wrapper so it never fights Reveal's own transform */}
              <div className="[perspective:1000px]">
                <div className="group relative rounded-2xl transition-all duration-300 [transform-style:preserve-3d] motion-safe:md:hover:z-10 motion-safe:md:hover:[transform:rotateX(3deg)_rotateY(-4deg)_translateY(-6px)_scale(1.015)] md:hover:shadow-2xl md:hover:shadow-primary/15">
                  <PostCard post={post} />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-white/15 via-transparent to-transparent opacity-0 transition-opacity duration-300 md:group-hover:opacity-100"
                  />
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
