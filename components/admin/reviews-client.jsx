"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { moderateReviewAction } from "@/app/admin/support-actions";
import { formatDate } from "@/lib/utils/format";

export function ReviewsAdminClient({ reviews, editable }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null);

  async function set(reviewId, status) {
    setBusy(reviewId);
    const res = await moderateReviewAction({ reviewId, status });
    setBusy(null);
    if (!res.ok) return toast.error(res.error);
    toast.success(status === "hidden" ? "Review hidden." : "Review visible.");
    router.refresh();
  }

  if (reviews.length === 0) return <p className="text-sm text-muted-foreground">No reviews yet.</p>;
  return (
    <ul className="space-y-3">
      {reviews.map((r) => (
        <li key={r.id}>
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                {r.productName}
                <span className="flex items-center gap-2">
                  <Badge variant={r.status === "hidden" ? "outline" : "mint"}>{r.status}</Badge>
                  <span className="flex items-center gap-1 text-sm"><Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />{r.rating}/5</span>
                </span>
              </CardTitle>
              <p className="text-xs text-muted-foreground">{r.authorName} · {r.createdAt ? formatDate(r.createdAt) : ""}</p>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="font-semibold">{r.title}</p>
              <p className="text-muted-foreground">{r.text}</p>
              {editable && (
                <Button type="button" size="sm" variant="outline" disabled={busy === r.id} onClick={() => set(r.id, r.status === "hidden" ? "approved" : "hidden")}>
                  {r.status === "hidden" ? "Show again" : "Hide review"}
                </Button>
              )}
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
