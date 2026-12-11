"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AI_DISCLAIMER, ProductMiniList } from "@/components/ai/product-mini";
import { postAi } from "@/lib/ai/client";
import { cn } from "@/lib/utils";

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

// Card: halka 3D hover (CSS), reduced-motion mein band.
function AiCard({ title, description, children }) {
  return (
    <div className="[perspective:1000px]">
      <Card className="relative overflow-hidden transition-all duration-300 [transform-style:preserve-3d] hover:border-primary/40 hover:shadow-xl motion-safe:hover:[transform:rotateX(1deg)_rotateY(-1deg)_translateY(-2px)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 size-40 rounded-full bg-primary/10 blur-3xl"
        />
        <CardHeader className="relative">
          <CardTitle className="flex items-center gap-2.5 text-base">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </span>
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="relative">{children}</CardContent>
      </Card>
    </div>
  );
}

function AiButton({ busy, onClick, children }) {
  const reduce = useReducedMotion();
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={busy}
      className={cn(
        "group/ai relative overflow-hidden",
        !reduce &&
          "transition-transform duration-200 hover:-translate-y-0.5 active:scale-95",
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-left scale-x-0 bg-primary/10 transition-transform duration-500 ease-out group-hover/ai:scale-x-100"
      />
      <span className="relative flex items-center gap-2">
        {busy ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Sparkles className="size-4 text-primary transition-transform duration-300 group-hover/ai:rotate-12 group-hover/ai:scale-110" />
        )}
        {children}
        {!busy && (
          <ArrowRight className="size-4 transition-transform duration-300 group-hover/ai:translate-x-1.5" />
        )}
      </span>
    </Button>
  );
}

function Thinking() {
  const reduce = useReducedMotion();
  return (
    <div role="status" aria-live="polite" className="mt-3 space-y-2">
      <p className="text-xs text-muted-foreground">Thinking...</p>
      {[100, 80, 55].map((w) => (
        <div
          key={w}
          aria-hidden="true"
          className={cn("h-3 rounded bg-muted", !reduce && "animate-pulse")}
          style={{ width: `${w}%` }}
        />
      ))}
    </div>
  );
}

function Reveal({ children }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Again({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group/rf mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <RefreshCw className="size-3.5 transition-transform duration-500 group-hover/rf:rotate-180" />
      <span className="relative">
        Ask again
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/rf:scale-x-100"
        />
      </span>
    </button>
  );
}

export function AiRecommendations({ productId }) {
  const [s, run] = useAiCall("recommend", { productId });
  const reasons = Object.fromEntries(
    (s.data?.items ?? []).map((i) => [i.productId, i.reason]),
  );
  return (
    <AiCard
      title="AI picks for you"
      description="Alternatives and upgrades chosen from our catalog."
    >
      {s.status !== "done" && (
        <AiButton busy={s.status === "loading"} onClick={run}>
          Recommend similar products
        </AiButton>
      )}
      {s.status === "loading" && <Thinking />}
      {s.status === "error" && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {s.error}
        </p>
      )}
      {s.status === "done" && (
        <Reveal>
          <p className="text-sm">{s.data.summary}</p>
          <ProductMiniList
            ids={s.data.items.map((i) => i.productId)}
            reasons={reasons}
          />
          {s.data.items.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No suggestions right now.
            </p>
          )}
          <p className="mt-3 text-[11px] text-muted-foreground">
            {AI_DISCLAIMER}
          </p>
          <Again onClick={run} />
        </Reveal>
      )}
    </AiCard>
  );
}

const SENTIMENT = (v) => {
  const t = String(v ?? "").toLowerCase();
  return t.includes("pos") ? "mint" : "secondary";
};

export function AiReviewSummary({ productId }) {
  const [s, run] = useAiCall("reviews", { productId });
  const d = s.data;
  return (
    <AiCard
      title="AI review summary"
      description="A quick read of what customers wrote."
    >
      {s.status !== "done" && (
        <AiButton busy={s.status === "loading"} onClick={run}>
          Summarize reviews
        </AiButton>
      )}
      {s.status === "loading" && <Thinking />}
      {s.status === "error" && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {s.error}
        </p>
      )}
      {d && d.reviewCount === 0 && (
        <Reveal>
          <p className="text-sm text-muted-foreground">
            No customer reviews for this product yet.
          </p>
        </Reveal>
      )}
      {d && d.reviewCount > 0 && (
        <Reveal>
          <div className="space-y-3 text-sm">
            <p>
              {d.summary}{" "}
              <Badge variant={SENTIMENT(d.sentiment)}>{d.sentiment}</Badge>
            </p>
            {d.pros.length > 0 && (
              <div>
                <p className="font-semibold">Customers like</p>
                <ul className="mt-1 space-y-1 text-muted-foreground">
                  {d.pros.map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {d.cons.length > 0 && (
              <div>
                <p className="font-semibold">Customers mention</p>
                <ul className="mt-1 space-y-1 text-muted-foreground">
                  {d.cons.map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <X className="mt-0.5 size-4 shrink-0 text-destructive" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              Based on {d.reviewCount} review(s). {AI_DISCLAIMER}
            </p>
          </div>
          <Again onClick={run} />
        </Reveal>
      )}
    </AiCard>
  );
}
