"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { moderateReviewAction } from "@/app/admin/support-actions";
import { formatDate } from "@/lib/utils/format";

const statusText = (s) =>
  s === "hidden" ? "Hidden" : s === "approved" ? "Visible" : s;

// 5 sitare + screen reader ke liye "4 out of 5 stars".
function Stars({ rating }) {
  const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return (
    <span
      className="flex items-center gap-0.5"
      role="img"
      aria-label={`${n} out of 5 stars`}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={
            "size-4 " +
            (i < n
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/40")
          }
        />
      ))}
    </span>
  );
}

export function ReviewsAdminClient({ reviews, editable }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");

  async function set(reviewId, status) {
    setBusy(reviewId);
    try {
      const res = await moderateReviewAction({ reviewId, status });
      if (!res?.ok)
        return toast.error(
          res?.error ?? "Could not update the review. Try again.",
        );
      toast.success(status === "hidden" ? "Review hidden." : "Review visible.");
      router.refresh();
    } catch {
      toast.error(
        "Could not update the review. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  const stats = useMemo(() => {
    const hidden = reviews.filter((r) => r.status === "hidden").length;
    const sum = reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0);
    return {
      hidden,
      visible: reviews.length - hidden,
      avg: reviews.length ? (sum / reviews.length).toFixed(1) : "0.0",
    };
  }, [reviews]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return reviews.filter((r) => {
      if (filter === "hidden" && r.status !== "hidden") return false;
      if (filter === "visible" && r.status === "hidden") return false;
      if (filter === "low" && !(Number(r.rating) <= 2)) return false;
      if (!needle) return true;
      return `${r.productName} ${r.authorName} ${r.title} ${r.text}`
        .toLowerCase()
        .includes(needle);
    });
  }, [reviews, q, filter]);

  if (reviews.length === 0)
    return (
      <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        No reviews yet. Customer reviews will show up here for you to moderate.
      </p>
    );

  const chips = [
    ["all", `All (${reviews.length})`],
    ["visible", `Visible (${stats.visible})`],
    ["hidden", `Hidden (${stats.hidden})`],
    ["low", "1-2 stars"],
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Average rating{" "}
        <span className="font-semibold text-foreground">{stats.avg}</span> from{" "}
        {reviews.length} review{reviews.length === 1 ? "" : "s"}.
      </p>
      <div className="space-y-3">
        <div className="relative sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search product, author, text..."
            aria-label="Search reviews"
            className="pl-9"
          />
        </div>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter reviews"
        >
          {chips.map(([key, text]) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={filter === key ? "default" : "outline"}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {text}
            </Button>
          ))}
        </div>
      </div>

      <ul className="space-y-3">
        {shown.length === 0 && (
          <li className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No reviews match your search or filter.
          </li>
        )}
        {shown.map((r) => {
          const hidden = r.status === "hidden";
          return (
            <li key={r.id}>
              <Card className={hidden ? "opacity-80" : ""}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                    {r.productName}
                    <span className="flex items-center gap-3">
                      <Badge variant={hidden ? "outline" : "mint"}>
                        {statusText(r.status)}
                      </Badge>
                      <Stars rating={r.rating} />
                    </span>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {r.authorName} ·{" "}
                    {r.createdAt ? formatDate(r.createdAt) : ""}
                  </p>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-muted-foreground">{r.text}</p>
                  {editable && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy === r.id}
                      onClick={() => set(r.id, hidden ? "approved" : "hidden")}
                    >
                      {busy === r.id && (
                        <Loader2 className="size-4 animate-spin" />
                      )}
                      {hidden ? "Show again" : "Hide review"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
