import { BadgeCheck, Quote } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { RatingStars } from "@/components/product/rating-stars";
import { SectionHeading } from "@/components/shared/section-heading";
import { getLatestApprovedReviews } from "@/services/server/reviews";

// Server component, zero client JS. Hover lift is CSS-only and switched off for reduced motion.
export async function ReviewsSection() {
  const reviews = await getLatestApprovedReviews(6);
  if (!reviews || reviews.length === 0) return null;

  return (
    <section className="container-page mt-24" aria-labelledby="reviews-heading">
      <Reveal>
        <SectionHeading
          id="reviews-heading"
          eyebrow="Testimonials"
          title="Loved by customers across Pakistan"
          description="Real reviews from verified buyers."
        />
      </Reveal>

      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {reviews.map((r, i) => {
          const name = r.authorName?.trim() || "Customer";
          return (
            <li key={r.id} className="contents">
              <Reveal delay={(i % 3) * 0.07} y={16} className="h-full">
                <figure className="group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  <Quote
                    className="pointer-events-none absolute -right-2 -top-2 size-20 rotate-6 text-primary/[0.07] transition-transform duration-500 group-hover:rotate-0 motion-reduce:transition-none"
                    aria-hidden
                  />

                  <div className="relative flex items-center justify-between gap-3">
                    <RatingStars rating={r.rating} />
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <BadgeCheck className="size-3.5" aria-hidden /> Verified
                    </span>
                  </div>

                  <blockquote className="relative mt-4 flex-1">
                    {r.title && (
                      <p className="text-base font-bold leading-snug">
                        {r.title}
                      </p>
                    )}
                    <p
                      className={`${r.title ? "mt-2" : ""} line-clamp-6 text-sm leading-relaxed text-muted-foreground`}
                    >
                      {r.text}
                    </p>
                  </blockquote>

                  <figcaption className="relative mt-6 flex items-center gap-3 border-t pt-4">
                    <span
                      aria-hidden
                      className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 font-heading font-bold text-primary"
                    >
                      {name[0].toUpperCase()}
                    </span>
                    <span className="min-w-0 text-sm">
                      <span className="block truncate font-semibold">
                        {name}
                      </span>
                      {r.productName && (
                        <span className="block truncate text-xs text-muted-foreground">
                          Bought {r.productName}
                        </span>
                      )}
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
