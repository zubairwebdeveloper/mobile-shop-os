"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AI_DISCLAIMER, ProductMiniList } from "@/components/ai/product-mini";
import { postAi } from "@/lib/ai/client";
import { useCatalogProducts } from "@/providers/catalog-provider";
import { budgetSchema, searchSchema } from "@/lib/validations/ai";

const PRIORITIES = ["camera", "battery", "gaming", "display", "performance", "value", "compact"];

function Result({ state, children }) {
  if (state.status === "loading") return <p role="status" className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Thinking...</p>;
  if (state.status === "error") return <p role="alert" className="mt-4 text-sm text-destructive">{state.error}</p>;
  if (state.status === "done") return <div className="mt-4 text-sm">{children}<p className="mt-3 text-[11px] text-muted-foreground">{AI_DISCLAIMER}</p></div>;
  return null;
}

function useTool(path) {
  const [state, setState] = useState({ status: "idle", data: null, error: "" });
  async function run(body) {
    setState({ status: "loading", data: null, error: "" });
    try {
      setState({ status: "done", data: await postAi(path, body), error: "" });
    } catch (e) {
      setState({ status: "error", data: null, error: e.message });
    }
  }
  return [state, run];
}

function SmartSearch() {
  const [state, run] = useTool("search");
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({ resolver: zodResolver(searchSchema), defaultValues: { query: "" } });
  return (
    <Card>
      <form onSubmit={handleSubmit((v) => run(v))} noValidate>
        <CardHeader>
          <CardTitle>Smart search</CardTitle>
          <CardDescription>Describe what you want in plain words, e.g. "Samsung under 150000 with a great camera".</CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            <Controller name="query" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="ai-search">What are you looking for?</FieldLabel>
                <Input {...field} id="ai-search" maxLength={200} aria-invalid={fieldState.invalid} disabled={state.status === "loading"} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Button type="submit" disabled={state.status === "loading" || isSubmitting}>Search with AI</Button>
          </FieldGroup>
          <Result state={state}>
            <p>{state.data?.interpretation}</p>
            {state.data?.productIds.length === 0 ? <p className="mt-2 text-muted-foreground">No products matched. Try loosening your request.</p> : <ProductMiniList ids={state.data?.productIds ?? []} />}
          </Result>
        </CardContent>
      </form>
    </Card>
  );
}

function BudgetAdvisor() {
  const [state, run] = useTool("budget");
  const { control, handleSubmit } = useForm({ resolver: zodResolver(budgetSchema), defaultValues: { budget: 100000, priorities: [], notes: "" } });
  const reasons = Object.fromEntries((state.data?.items ?? []).map((i) => [i.productId, i.reason]));
  return (
    <Card>
      <form onSubmit={handleSubmit((v) => run(v))} noValidate>
        <CardHeader>
          <CardTitle>Budget advisor</CardTitle>
          <CardDescription>Tell us your budget and what matters most. Only in-stock phones within budget are considered.</CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            <Controller name="budget" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="ai-budget">Budget (Rs.)</FieldLabel>
                <Input id="ai-budget" inputMode="numeric" value={Number.isNaN(field.value) ? "" : field.value} onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))} aria-invalid={fieldState.invalid} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Controller name="priorities" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Priorities (up to 4)</FieldLabel>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {PRIORITIES.map((p) => (
                    <label key={p} className="flex items-center gap-2 text-sm capitalize">
                      <Checkbox checked={field.value.includes(p)} onCheckedChange={(on) => field.onChange(on ? [...field.value, p].slice(0, 4) : field.value.filter((x) => x !== p))} />
                      {p}
                    </label>
                  ))}
                </div>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Button type="submit" disabled={state.status === "loading"}>Advise me</Button>
          </FieldGroup>
          <Result state={state}>
            <p>{state.data?.summary}</p>
            <ProductMiniList ids={(state.data?.items ?? []).map((i) => i.productId)} reasons={reasons} />
          </Result>
        </CardContent>
      </form>
    </Card>
  );
}

function AiCompare() {
  const catalog = useCatalogProducts();
  const phones = catalog.filter((p) => p.category === "smartphones");
  const [state, run] = useTool("compare");
  const [ids, setIds] = useState(["", ""]);
  const chosen = ids.filter(Boolean);
  const name = (id) => catalog.find((p) => p.id === id)?.name ?? id;
  return (
    <Card>
      <CardHeader>
        <CardTitle>AI phone comparison</CardTitle>
        <CardDescription>Pick 2 or 3 phones for an easy-to-read comparison based on their specs.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          {[0, 1, 2].map((i) => (
            <Field key={i}>
              <FieldLabel htmlFor={`ai-cmp-${i}`}>Phone {i + 1}{i === 2 ? " (optional)" : ""}</FieldLabel>
              <Select value={ids[i] ?? ""} onValueChange={(v) => setIds((cur) => { const n = [...cur]; n[i] = v === "__none" ? "" : v; return n; })}>
                <SelectTrigger id={`ai-cmp-${i}`}><SelectValue placeholder="Choose a phone" /></SelectTrigger>
                <SelectContent>
                  {i === 2 && <SelectItem value="__none">None</SelectItem>}
                  {phones.map((p) => <SelectItem key={p.id} value={p.id} disabled={ids.some((x, j) => j !== i && x === p.id)}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {i === 0 && <FieldDescription>Prices shown below are live from our catalog.</FieldDescription>}
            </Field>
          ))}
          <Button type="button" disabled={chosen.length < 2 || state.status === "loading"} onClick={() => run({ productIds: chosen })}>Compare with AI</Button>
        </FieldGroup>
        <Result state={state}>
          <p>{state.data?.summary}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {state.data?.products.map((p) => (
              <div key={p.productId} className="rounded-xl border p-3">
                <p className="font-semibold">{name(p.productId)}</p>
                <ul className="mt-1 list-disc pl-5 text-accent">{p.pros.map((t) => <li key={t}><span className="text-foreground">{t}</span></li>)}</ul>
                <ul className="mt-1 list-disc pl-5 text-destructive">{p.cons.map((t) => <li key={t}><span className="text-foreground">{t}</span></li>)}</ul>
              </div>
            ))}
          </div>
          <p className="mt-3 font-semibold">Verdict</p>
          <p>{state.data?.verdict}</p>
          <ProductMiniList ids={chosen} />
        </Result>
      </CardContent>
    </Card>
  );
}

export function AiHub() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <SmartSearch />
      <BudgetAdvisor />
      <div className="lg:col-span-2"><AiCompare /></div>
    </div>
  );
}
