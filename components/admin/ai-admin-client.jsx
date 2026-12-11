"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Copy, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldGroup,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Reveal } from "@/components/animations/reveal";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { saveProductDescriptionAction } from "@/app/admin/actions";
import { postAi } from "@/lib/ai/client";
import { formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

const NOTE =
  "AI commentary can be wrong. The figures above come straight from your data; check them in Reports before acting.";

// Sirf sawal ke namoone: click karne par input mein bharte hain, khud nahi bhejte.
const SUGGESTIONS = [
  "Which items are running low?",
  "How much COD is pending?",
  "What sold best this month?",
  "Which orders are still open?",
];

function useAi(path) {
  const [state, setState] = useState({ status: "idle", data: null, error: "" });
  async function run(body) {
    setState({ status: "loading", data: null, error: "" });
    try {
      setState({
        status: "done",
        data: await postAi(`admin/${path}`, body),
        error: "",
      });
    } catch (e) {
      setState({ status: "error", data: null, error: e.message });
    }
  }
  return [state, run];
}

const Err = ({ s }) =>
  s.status === "error" ? (
    <p role="alert" className="mt-3 text-sm text-destructive">
      {s.error}
    </p>
  ) : null;

// AI button: hover par chamak sweep, sparkle ghoomta hai, arrow slide hota hai.
function AiButton({ loading, children, className, ...props }) {
  return (
    <Button
      {...props}
      className={cn(
        "group/ai relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-95",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/ai:scale-x-100"
      />
      <span className="relative flex items-center gap-1.5">
        {loading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Sparkles className="size-4 transition-transform duration-500 group-hover/ai:rotate-180" />
        )}
        {children}
        {!loading && (
          <ArrowRight className="size-4 -ml-1 w-0 opacity-0 transition-all duration-300 group-hover/ai:ml-0 group-hover/ai:w-4 group-hover/ai:opacity-100" />
        )}
      </span>
    </Button>
  );
}

function Thinking() {
  const reduce = useReducedMotion();
  return (
    <p
      role="status"
      className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"
    >
      <span className="flex gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-1.5 rounded-full bg-primary"
            animate={
              reduce ? undefined : { opacity: [0.25, 1, 0.25], y: [0, -3, 0] }
            }
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </span>
      Thinking about your data
    </p>
  );
}

function CopyButton({ text, label }) {
  const [done, setDone] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={copy}
      aria-label={label}
    >
      {done ? <Check className="text-primary" /> : <Copy />}{" "}
      {done ? "Copied" : "Copy"}
    </Button>
  );
}

function AskAssistant() {
  const [s, run] = useAi("assistant");
  const [q, setQ] = useState("");
  const ready = q.trim().length >= 3;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-primary" /> Ask about your shop
        </CardTitle>
        <CardDescription>
          Answers use your last 30 days of orders, stock and finances. Customer
          details are never sent to AI.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ready) run({ question: q });
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ai-q">Your question</FieldLabel>
              <Input
                id="ai-q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                maxLength={400}
                placeholder="e.g. Which items are running low and how much COD is pending?"
              />
              <FieldDescription className="flex justify-between gap-2">
                <span>Press Enter to ask.</span>
                <span aria-hidden="true">{q.length}/400</span>
              </FieldDescription>
            </Field>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Example questions"
            >
              {SUGGESTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setQ(t)}
                  className="group/s inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold text-muted-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:text-foreground"
                >
                  {t}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-3 -translate-x-1 opacity-0 transition-all duration-200 group-hover/s:translate-x-0 group-hover/s:opacity-100"
                  />
                </button>
              ))}
            </div>
            <AiButton
              type="submit"
              loading={s.status === "loading"}
              disabled={s.status === "loading" || !ready}
            >
              Ask
            </AiButton>
          </FieldGroup>
        </form>
        {s.status === "loading" && <Thinking />}
        <Err s={s} />
        {s.data && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-4 rounded-xl border bg-muted/40 p-4"
          >
            <p className="whitespace-pre-wrap text-sm">{s.data.answer}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-[11px] text-muted-foreground">{NOTE}</p>
              <CopyButton text={s.data.answer} label="Copy answer" />
            </div>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

function Insights() {
  const [s, run] = useAi("insights");
  const [days, setDays] = useState("30");
  const f = s.data?.facts;
  const list = (title, items) =>
    items.length > 0 && (
      <div>
        <p className="font-semibold">{title}</p>
        <ul className="list-disc pl-5 text-muted-foreground">
          {items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-primary" /> Sales insights
        </CardTitle>
        <CardDescription>
          Numbers are computed by the server; AI only comments on them.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger aria-label="Period" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <AiButton
            type="button"
            onClick={() => run({ days: Number(days) })}
            loading={s.status === "loading"}
            disabled={s.status === "loading"}
          >
            Generate insights
          </AiButton>
        </div>
        {s.status === "loading" && <Thinking />}
        <Err s={s} />
        {f && (
          <div className="mt-4 space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Revenue", formatPrice(f.revenue)],
                ["Gross profit", formatPrice(f.grossProfit)],
                ["Margin", `${f.marginPct}%`],
                ["Open orders", f.openOrders],
              ].map(([k, v]) => (
                <Tilt3D key={k} className="rounded-xl" max={5}>
                  <div className="h-full rounded-xl border bg-card p-3">
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="font-bold">{v}</dd>
                  </div>
                </Tilt3D>
              ))}
            </dl>
            {list("Highlights", s.data.insights.highlights)}
            {list("Risks", s.data.insights.risks)}
            {list("Suggested actions", s.data.insights.actions)}
            <p className="text-[11px] text-muted-foreground">{NOTE}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DescriptionGenerator({ products, editable }) {
  const [s, run] = useAi("description");
  const [productId, setProductId] = useState("");
  const [tone, setTone] = useState("professional");
  const [draft, setDraft] = useState(null); // admin ki edit; null = AI ka original draft
  const [saving, setSaving] = useState(false);

  async function generate() {
    await run({ productId, tone });
  }
  const text = draft ?? s.data?.description ?? "";
  const setText = setDraft;

  async function save() {
    setSaving(true);
    const res = await saveProductDescriptionAction({
      productId,
      description: text,
    });
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success("Description saved to the product.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-primary" /> Product description
          generator
        </CardTitle>
        <CardDescription>
          AI writes a draft from the product's specs. Nothing is saved until you
          review and press Save.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ai-prod">Product</FieldLabel>
              <Select
                value={productId}
                onValueChange={(v) => {
                  setProductId(v);
                  setDraft(null);
                }}
              >
                <SelectTrigger id="ai-prod">
                  <SelectValue placeholder="Choose a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="ai-tone">Tone</FieldLabel>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger id="ai-tone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="friendly">Friendly</SelectItem>
                  <SelectItem value="concise">Concise</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <AiButton
            type="button"
            onClick={() => {
              setDraft(null);
              generate();
            }}
            loading={s.status === "loading"}
            disabled={!productId || s.status === "loading"}
          >
            Generate draft
          </AiButton>
        </FieldGroup>
        {s.status === "loading" && <Thinking />}
        <Err s={s} />
        {s.status === "done" && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-4 space-y-3"
          >
            <Field>
              <FieldLabel htmlFor="ai-desc">Draft (editable)</FieldLabel>
              <Textarea
                id="ai-desc"
                rows={6}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={1200}
              />
              <FieldDescription className="flex justify-between gap-2">
                <span>
                  Check every spec claim before saving. Prices are never
                  included.
                </span>
                <span aria-hidden="true">{text.length}/1200</span>
              </FieldDescription>
            </Field>
            {s.data.bullets.length > 0 && (
              <ul className="list-disc pl-5 text-sm text-muted-foreground">
                {s.data.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {editable && (
                <Button
                  type="button"
                  onClick={save}
                  disabled={saving || text.trim().length < 20}
                  className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95"
                >
                  {saving && <Loader2 className="size-4 animate-spin" />} Save
                  to product
                </Button>
              )}
              <CopyButton text={text} label="Copy draft" />
            </div>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

export function AiAdminClient({ products, editable }) {
  return (
    <div className="space-y-6">
      <Reveal y={16}>
        <AskAssistant />
      </Reveal>
      <Reveal y={16}>
        <Insights />
      </Reveal>
      <Reveal y={16}>
        <DescriptionGenerator products={products} editable={editable} />
      </Reveal>
    </div>
  );
}
