"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { saveProductDescriptionAction } from "@/app/admin/actions";
import { postAi } from "@/lib/ai/client";
import { formatPrice } from "@/lib/utils/format";

const NOTE = "AI commentary can be wrong. The figures above come straight from your data; check them in Reports before acting.";

function useAi(path) {
  const [state, setState] = useState({ status: "idle", data: null, error: "" });
  async function run(body) {
    setState({ status: "loading", data: null, error: "" });
    try {
      setState({ status: "done", data: await postAi(`admin/${path}`, body), error: "" });
    } catch (e) {
      setState({ status: "error", data: null, error: e.message });
    }
  }
  return [state, run];
}

const Err = ({ s }) => (s.status === "error" ? <p role="alert" className="mt-3 text-sm text-destructive">{s.error}</p> : null);

function AskAssistant() {
  const [s, run] = useAi("assistant");
  const [q, setQ] = useState("");
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4 text-primary" /> Ask about your shop</CardTitle>
        <CardDescription>Answers use your last 30 days of orders, stock and finances. Customer details are never sent to AI.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 3) run({ question: q }); }}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ai-q">Your question</FieldLabel>
              <Input id="ai-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={400} placeholder="e.g. Which items are running low and how much COD is pending?" />
            </Field>
            <Button type="submit" disabled={s.status === "loading" || q.trim().length < 3}>
              {s.status === "loading" && <Loader2 className="size-4 animate-spin" />} Ask
            </Button>
          </FieldGroup>
        </form>
        <Err s={s} />
        {s.data && <p className="mt-4 whitespace-pre-wrap text-sm">{s.data.answer}</p>}
        {s.data && <p className="mt-2 text-[11px] text-muted-foreground">{NOTE}</p>}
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
        <ul className="list-disc pl-5 text-muted-foreground">{items.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
    );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4 text-primary" /> Sales insights</CardTitle>
        <CardDescription>Numbers are computed by the server; AI only comments on them.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger aria-label="Period" className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button type="button" onClick={() => run({ days: Number(days) })} disabled={s.status === "loading"}>
            {s.status === "loading" && <Loader2 className="size-4 animate-spin" />} Generate insights
          </Button>
        </div>
        <Err s={s} />
        {f && (
          <div className="mt-4 space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[["Revenue", formatPrice(f.revenue)], ["Gross profit", formatPrice(f.grossProfit)], ["Margin", `${f.marginPct}%`], ["Open orders", f.openOrders]].map(([k, v]) => (
                <div key={k} className="rounded-xl border p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-bold">{v}</dd></div>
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
    const res = await saveProductDescriptionAction({ productId, description: text });
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success("Description saved to the product.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4 text-primary" /> Product description generator</CardTitle>
        <CardDescription>AI writes a draft from the product's specs. Nothing is saved until you review and press Save.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ai-prod">Product</FieldLabel>
              <Select value={productId} onValueChange={(v) => { setProductId(v); setDraft(null); }}>
                <SelectTrigger id="ai-prod"><SelectValue placeholder="Choose a product" /></SelectTrigger>
                <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="ai-tone">Tone</FieldLabel>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger id="ai-tone"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="friendly">Friendly</SelectItem>
                  <SelectItem value="concise">Concise</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Button type="button" onClick={() => { setDraft(null); generate(); }} disabled={!productId || s.status === "loading"}>
            {s.status === "loading" && <Loader2 className="size-4 animate-spin" />} Generate draft
          </Button>
        </FieldGroup>
        <Err s={s} />
        {s.status === "done" && (
          <div className="mt-4 space-y-3">
            <Field>
              <FieldLabel htmlFor="ai-desc">Draft (editable)</FieldLabel>
              <Textarea id="ai-desc" rows={6} value={text} onChange={(e) => setText(e.target.value)} maxLength={1200} />
              <FieldDescription>Check every spec claim before saving. Prices are never included.</FieldDescription>
            </Field>
            {s.data.bullets.length > 0 && <ul className="list-disc pl-5 text-sm text-muted-foreground">{s.data.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
            {editable && (
              <Button type="button" onClick={save} disabled={saving || text.trim().length < 20}>
                {saving && <Loader2 className="size-4 animate-spin" />} Save to product
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AiAdminClient({ products, editable }) {
  return (
    <div className="space-y-6">
      <AskAssistant />
      <Insights />
      <DescriptionGenerator products={products} editable={editable} />
    </div>
  );
}
