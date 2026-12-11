import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
// 1200 -> "1.2k", 15000 -> "15k"
const short = (n) =>
  n >= 1000
    ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k`
    : String(n);

// Paanch sitare, jinme 4.3 jaisi rating par aakhri sitara 30% bharta hai (pehle sirf poore sitare the).
function StarRow({ value, size }) {
  return (
    <span className="flex" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const pct = Math.round(clamp(value - (i - 1), 0, 1) * 100);
        return (
          <span key={i} className={cn("relative inline-block shrink-0", size)}>
            <Star
              className={cn("absolute inset-0 text-muted-foreground/40", size)}
            />
            {pct > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${pct}%` }}
              >
                <Star
                  className={cn(
                    "max-w-none fill-amber-400 text-amber-400 drop-shadow-[0_0_2px_rgb(251_191_36/0.45)]",
                    size,
                  )}
                />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

// Pehle jaisa hi API: rating, count, className, size. Naye optional props: variant ("compact"), reviewsHref.
// Server aur client, dono jagah chalta hai (koi hook nahi).
export function RatingStars({
  rating,
  count,
  className,
  size = "size-3.5",
  variant = "default",
  reviewsHref,
}) {
  const value = Number(rating);

  // Pehle rating undefined hone par page crash hota tha (rating.toFixed).
  if (!Number.isFinite(value) || value <= 0) {
    return (
      <p className={cn("text-xs text-muted-foreground", className)}>
        No reviews yet
      </p>
    );
  }

  const safe = clamp(value, 0, 5);
  const countText = count != null ? `(${short(count)})` : null;
  const label = `Rated ${safe.toFixed(1)} out of 5${count != null ? ` based on ${count} review${count === 1 ? "" : "s"}` : ""}`;
  const countNode =
    countText &&
    (reviewsHref ? (
      <a
        href={reviewsHref}
        className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        {countText}
      </a>
    ) : (
      <span className="text-xs text-muted-foreground">{countText}</span>
    ));

  if (variant === "compact") {
    return (
      <div className={cn("flex items-center gap-1", className)}>
        <Star
          className={cn("fill-amber-400 text-amber-400", size)}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold">{safe.toFixed(1)}</span>
        {countNode}
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <StarRow value={safe} size={size} />
      <span className="text-xs font-semibold">{safe.toFixed(1)}</span>
      {countNode}
      <span className="sr-only">{label}</span>
    </div>
  );
}

// Naya: 5 se 1 star tak kitne reviews hain, bars ke saath. distribution = { 5: 40, 4: 12, 3: 3, 2: 1, 1: 0 }
export function RatingBreakdown({ distribution = {}, className }) {
  const rows = [5, 4, 3, 2, 1].map((s) => ({
    s,
    n: Number(distribution[s]) || 0,
  }));
  const total = rows.reduce((a, r) => a + r.n, 0);
  return (
    <ul className={cn("space-y-1.5", className)} aria-label="Rating breakdown">
      {rows.map(({ s, n }) => {
        const pct = total ? Math.round((n / total) * 100) : 0;
        return (
          <li key={s} className="flex items-center gap-2 text-xs">
            <span className="flex w-7 shrink-0 items-center gap-0.5 font-semibold tabular-nums">
              {s}
              <Star
                className="size-3 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
            </span>
            <span
              className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label={`${s} star: ${n} review${n === 1 ? "" : "s"}, ${pct}%`}
            >
              <span
                className="block h-full rounded-full bg-amber-400 transition-[width] duration-700 motion-reduce:transition-none"
                style={{ width: `${pct}%` }}
              />
            </span>
            <span className="w-9 shrink-0 text-right tabular-nums text-muted-foreground">
              {pct}%
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// Naya: product page ke liye poora summary card (bada number + sitare + breakdown).
export function RatingSummary({ rating, count, distribution, className }) {
  const value = Number(rating);
  if (!Number.isFinite(value) || value <= 0 || !count) {
    return (
      <p
        className={cn(
          "rounded-2xl border border-dashed p-5 text-sm text-muted-foreground",
          className,
        )}
      >
        No reviews yet. Be the first to share your experience.
      </p>
    );
  }
  return (
    <div
      className={cn(
        "grid gap-6 rounded-2xl border bg-card p-5 sm:grid-cols-[auto_1fr] sm:items-center",
        className,
      )}
    >
      <div className="text-center sm:px-4">
        <p className="font-heading text-5xl font-extrabold tabular-nums">
          {clamp(value, 0, 5).toFixed(1)}
        </p>
        <div className="mt-1 flex justify-center">
          <StarRow value={clamp(value, 0, 5)} size="size-4" />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {short(count)} review{count === 1 ? "" : "s"}
        </p>
        <span className="sr-only">
          Rated {clamp(value, 0, 5).toFixed(1)} out of 5 based on {count}{" "}
          reviews
        </span>
      </div>
      {distribution && <RatingBreakdown distribution={distribution} />}
    </div>
  );
}
