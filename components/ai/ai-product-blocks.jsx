"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AI_DISCLAIMER, ProductMiniList } from "@/components/ai/product-mini";
import { postAi } from "@/lib/ai/client";

function useAiCall(path, body) {
  const [state, setState] = useState({ status: "idle", data: null, error: "" });
  async function run() {
    setState({ status: "loading", data: null, error: "" });
    try {
      setState({ status: "done", data: await postAi(path, body), error: "" });
    } catch (e) {
      setState({ status: "error", data: null, error: e.message });
    }
  }
  return [state, run];
}

export function AiRecommendations({ productId }) {
  const [s, run] = useAiCall("recommend", { productId });
  const reasons = Object.fromEntries((s.data?.items ?? []).map((i) => [i.productId, i.reason]));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4 text-primary" /> AI picks for you</CardTitle>
        <CardDescription>Alternatives and upgrades chosen from our catalog.</CardDescription>
      </CardHeader>
      <CardContent>
        {s.status !== "done" && (
          <Button type="button" variant="outline" onClick={run} disabled={s.status === "loading"}>
            {s.status === "loading" && <Loader2 className="size-4 animate-spin" />}
            Recommend similar products
          </Button>
        )}
        {s.status === "error" && <p role="alert" className="mt-3 text-sm text-destructive">{s.error}</p>}
        {s.status === "done" && (
          <>
            <p className="text-sm">{s.data.summary}</p>
            <ProductMiniList ids={s.data.items.map((i) => i.productId)} reasons={reasons} />
            {s.data.items.length === 0 && <p className="text-sm text-muted-foreground">No suggestions right now.</p>}
            <p className="mt-3 text-[11px] text-muted-foreground">{AI_DISCLAIMER}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function AiReviewSummary({ productId }) {
  const [s, run] = useAiCall("reviews", { productId });
  const d = s.data;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4 text-primary" /> AI review summary</CardTitle>
        <CardDescription>A quick read of what customers wrote.</CardDescription>
      </CardHeader>
      <CardContent>
        {s.status !== "done" && (
          <Button type="button" variant="outline" onClick={run} disabled={s.status === "loading"}>
            {s.status === "loading" && <Loader2 className="size-4 animate-spin" />}
            Summarize reviews
          </Button>
        )}
        {s.status === "error" && <p role="alert" className="mt-3 text-sm text-destructive">{s.error}</p>}
        {d && d.reviewCount === 0 && <p className="text-sm text-muted-foreground">No customer reviews for this product yet.</p>}
        {d && d.reviewCount > 0 && (
          <div className="space-y-3 text-sm">
            <p>{d.summary} <Badge variant="secondary">{d.sentiment}</Badge></p>
            {d.pros.length > 0 && (
              <div>
                <p className="font-semibold">Customers like</p>
                <ul className="list-disc pl-5 text-muted-foreground">{d.pros.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            )}
            {d.cons.length > 0 && (
              <div>
                <p className="font-semibold">Customers mention</p>
                <ul className="list-disc pl-5 text-muted-foreground">{d.cons.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">Based on {d.reviewCount} review(s). {AI_DISCLAIMER}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
