import { Star } from "lucide-react";
import { SectionHeading } from "@/components/shared/section-heading";
import { formatDate } from "@/lib/utils/format";

export function ProductReviews({ reviews }) {
  if (!reviews.length) return null;
  const avg = reviews.reduce((n, r) => n + r.rating, 0) / reviews.length;
  return (
    <section className="mt-24" aria-labelledby="reviews-heading">
      <SectionHeading id="reviews-heading" eyebrow="Verified buyers" title={`Customer reviews (${avg.toFixed(1)}/5 from ${reviews.length})`} />
      <ul className="grid gap-4 md:grid-cols-2">
        {reviews.map((r, i) => (
          <li key={i} className="rounded-xl border p-4">
            <p className="flex items-center gap-1 text-sm font-semibold" aria-label={`${r.rating} out of 5`}>
              {Array.from({ length: 5 }, (_, n) => <Star key={n} aria-hidden="true" className={n < r.rating ? "size-4 fill-amber-400 text-amber-400" : "size-4 text-muted-foreground"} />)}
            </p>
            <p className="mt-2 font-semibold">{r.title}</p>
            <p className="text-sm text-muted-foreground">{r.text}</p>
            <p className="mt-2 text-xs text-muted-foreground">{r.authorName}{r.createdAt ? ` · ${formatDate(r.createdAt)}` : ""}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
