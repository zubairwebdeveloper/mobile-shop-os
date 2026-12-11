"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Loader2,
  Scale,
  Search,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AI_DISCLAIMER, ProductMiniList } from "@/components/ai/product-mini";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { postAi } from "@/lib/ai/client";
import { useCatalogProducts } from "@/providers/catalog-provider";
import { budgetSchema, searchSchema } from "@/lib/validations/ai";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/utils/format";

const PRIORITIES = [
  "camera",
  "battery",
  "gaming",
  "display",
  "performance",
  "value",
  "compact",
];
// Sirf misaalein (click par box mein likh jati hain); koi nateeja nahi.
const EXAMPLES = [
  "Best camera phone under 100000",
  "Long battery life for daily use",
  "Samsung with a great display",
];
const BUDGETS = [50000, 100000, 150000, 250000];

function isTyping(el) {
  if (!el) return false;
  const t = el.tagName;
  return (
    t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable
  );
}

function Kbd({ children }) {
  return (
    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
      {children}
    </kbd>
  );
}

// Card: halka 3D hover (CSS), reduced-motion mein band.
function ToolCard({
  icon: Icon,
  title,
  description,
  shortcut,
  children,
  className,
}) {
  return (
    <div className={cn("h-full [perspective:1100px]", className)}>
      <Card className="relative h-full overflow-hidden transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(1deg)_rotateY(-1deg)_translateY(-2px)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-primary/10 blur-3xl"
        />
        <CardHeader className="relative">
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-4.5" />
              </span>
              {title}
            </span>
            {shortcut && (
              <span className="hidden sm:block">
                <Kbd>{shortcut}</Kbd>
              </span>
            )}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="relative mt-4">{children}</CardContent>
      </Card>
    </div>
  );
}

function SubmitButton({ busy, children }) {
  const reduce = useReducedMotion();
  return (
    <Button
      type="submit"
      disabled={busy}
      className={cn(
        "group/ai relative overflow-hidden",
        !reduce &&
          "transition-transform duration-200 hover:-translate-y-0.5 active:scale-95",
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/ai:scale-x-100"
      />
      <span className="relative flex items-center gap-2">
        {busy ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Sparkles className="size-4 transition-transform duration-300 group-hover/ai:rotate-12 group-hover/ai:scale-110" />
        )}
        {children}
        {!busy && (
          <ArrowRight className="size-4 transition-transform duration-300 group-hover/ai:translate-x-1.5" />
        )}
      </span>
    </Button>
  );
}

function Result({ state, children }) {
  const reduce = useReducedMotion();
  if (state.status === "loading") {
    return (
      <div role="status" aria-live="polite" className="mt-4 space-y-2">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Thinking...
        </p>
        <div aria-hidden="true" className="space-y-2">
          {[100, 85, 60].map((w) => (
            <div
              key={w}
              className={cn("h-3 rounded bg-muted", !reduce && "animate-pulse")}
              style={{ width: `${w}%` }}
            />
          ))}
        </div>
      </div>
    );
  }
  if (state.status === "error")
    return (
      <p role="alert" className="mt-4 text-sm text-destructive">
        {state.error}
      </p>
    );
  if (state.status === "done") {
    return (
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm"
      >
        {children}
        <p className="mt-3 text-[11px] text-muted-foreground">
          {AI_DISCLAIMER}
        </p>
      </motion.div>
    );
  }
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
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(searchSchema),
    defaultValues: { query: "" },
  });
  const query = watch("query");
  const busy = state.status === "loading" || isSubmitting;
  return (
    <ToolCard
      icon={Search}
      title="Smart search"
      shortcut="1"
      description={
        'Describe what you want in plain words, e.g. "Samsung under 150000 with a great camera".'
      }
    >
      <form onSubmit={handleSubmit((v) => run(v))} noValidate>
        <FieldGroup>
          <Controller
            name="query"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="ai-search">
                  What are you looking for?
                </FieldLabel>
                <Input
                  {...field}
                  id="ai-search"
                  maxLength={200}
                  aria-invalid={fieldState.invalid}
                  disabled={state.status === "loading"}
                />
                <FieldDescription className="text-right tabular-nums">
                  {(query ?? "").length}/200
                </FieldDescription>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <div className="flex flex-wrap gap-2" aria-label="Examples">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={busy}
                onClick={() => {
                  setValue("query", ex, { shouldValidate: true });
                  document.getElementById("ai-search")?.focus();
                }}
                className="rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/5 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>
          <SubmitButton busy={busy}>Search with AI</SubmitButton>
        </FieldGroup>
        <Result state={state}>
          <p>{state.data?.interpretation}</p>
          {state.data?.productIds.length === 0 ? (
            <p className="mt-2 text-muted-foreground">
              No products matched. Try loosening your request.
            </p>
          ) : (
            <ProductMiniList ids={state.data?.productIds ?? []} />
          )}
        </Result>
      </form>
    </ToolCard>
  );
}

function BudgetAdvisor() {
  const [state, run] = useTool("budget");
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(budgetSchema),
    defaultValues: { budget: 100000, priorities: [], notes: "" },
  });
  const reasons = Object.fromEntries(
    (state.data?.items ?? []).map((i) => [i.productId, i.reason]),
  );
  return (
    <ToolCard
      icon={Wallet}
      title="Budget advisor"
      shortcut="2"
      description="Tell us your budget and what matters most. Only in-stock phones within budget are considered."
    >
      <form onSubmit={handleSubmit((v) => run(v))} noValidate>
        <FieldGroup>
          <Controller
            name="budget"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="ai-budget">Budget (Rs.)</FieldLabel>
                <Input
                  id="ai-budget"
                  inputMode="numeric"
                  value={Number.isNaN(field.value) ? "" : field.value}
                  onChange={(e) =>
                    field.onChange(
                      e.target.value === ""
                        ? Number.NaN
                        : Number(e.target.value),
                    )
                  }
                  aria-invalid={fieldState.invalid}
                />
                <div className="flex flex-wrap items-center gap-2">
                  {BUDGETS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => field.onChange(b)}
                      aria-pressed={field.value === b}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium tabular-nums transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        field.value === b
                          ? "border-primary bg-primary/10 text-primary"
                          : "text-muted-foreground hover:border-primary/50 hover:text-primary",
                      )}
                    >
                      {formatPrice(b)}
                    </button>
                  ))}
                </div>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <Controller
            name="priorities"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel>Priorities (up to 4)</FieldLabel>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {field.value.length}/4
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRIORITIES.map((p) => (
                    <label
                      key={p}
                      className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm capitalize transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/10 has-[[data-state=checked]]:text-primary"
                    >
                      <Checkbox
                        checked={field.value.includes(p)}
                        onCheckedChange={(on) =>
                          field.onChange(
                            on
                              ? [...field.value, p].slice(0, 4)
                              : field.value.filter((x) => x !== p),
                          )
                        }
                      />
                      {p}
                    </label>
                  ))}
                </div>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <SubmitButton busy={state.status === "loading"}>
            Advise me
          </SubmitButton>
        </FieldGroup>
        <Result state={state}>
          <p>{state.data?.summary}</p>
          <ProductMiniList
            ids={(state.data?.items ?? []).map((i) => i.productId)}
            reasons={reasons}
          />
        </Result>
      </form>
    </ToolCard>
  );
}

function AiCompare() {
  const reduce = useReducedMotion();
  const catalog = useCatalogProducts();
  const phones = catalog.filter((p) => p.category === "smartphones");
  const [state, run] = useTool("compare");
  const [ids, setIds] = useState(["", ""]);
  const chosen = ids.filter(Boolean);
  const name = (id) => catalog.find((p) => p.id === id)?.name ?? id;
  const busy = state.status === "loading";
  return (
    <ToolCard
      icon={Scale}
      title="AI phone comparison"
      shortcut="3"
      description="Pick 2 or 3 phones for an easy-to-read comparison based on their specs."
    >
      <FieldGroup>
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Field key={i}>
              <FieldLabel htmlFor={`ai-cmp-${i}`}>
                Phone {i + 1}
                {i === 2 ? " (optional)" : ""}
              </FieldLabel>
              <Select
                value={ids[i] ?? ""}
                onValueChange={(v) =>
                  setIds((cur) => {
                    const n = [...cur];
                    n[i] = v === "__none" ? "" : v;
                    return n;
                  })
                }
              >
                <SelectTrigger id={`ai-cmp-${i}`}>
                  <SelectValue placeholder="Choose a phone" />
                </SelectTrigger>
                <SelectContent>
                  {i === 2 && <SelectItem value="__none">None</SelectItem>}
                  {phones.map((p) => (
                    <SelectItem
                      key={p.id}
                      value={p.id}
                      disabled={ids.some((x, j) => j !== i && x === p.id)}
                    >
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {i === 0 && (
                <FieldDescription>
                  Prices shown below are live from our catalog.
                </FieldDescription>
              )}
            </Field>
          ))}
        </div>
        <Button
          type="button"
          disabled={chosen.length < 2 || busy}
          onClick={() => run({ productIds: chosen })}
          className={cn(
            "group/ai relative w-full overflow-hidden sm:w-fit",
            !reduce &&
              "transition-transform duration-200 hover:-translate-y-0.5 active:scale-95",
          )}
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/ai:scale-x-100"
          />
          <span className="relative flex items-center gap-2">
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4 transition-transform duration-300 group-hover/ai:rotate-12 group-hover/ai:scale-110" />
            )}
            Compare with AI
            {!busy && (
              <ArrowRight className="size-4 transition-transform duration-300 group-hover/ai:translate-x-1.5" />
            )}
          </span>
        </Button>
        {chosen.length < 2 && (
          <p className="-mt-2 text-xs text-muted-foreground">
            Choose at least 2 phones to compare.
          </p>
        )}
      </FieldGroup>
      <Result state={state}>
        <p>{state.data?.summary}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.data?.products.map((p, i) => (
            <motion.div
              key={p.productId}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + i * 0.08 }}
            >
              <Tilt3D className="rounded-xl" max={6}>
                <div className="h-full rounded-xl border bg-card p-3">
                  <p
                    className="font-semibold"
                    style={{ transform: "translateZ(18px)" }}
                  >
                    {name(p.productId)}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {p.pros.map((t) => (
                      <li key={t} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-2 space-y-1">
                    {p.cons.map((t) => (
                      <li key={t} className="flex items-start gap-2">
                        <X className="mt-0.5 size-4 shrink-0 text-destructive" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Tilt3D>
            </motion.div>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-primary/30 bg-card p-3">
          <p className="font-semibold">Verdict</p>
          <p>{state.data?.verdict}</p>
        </div>
        <ProductMiniList ids={chosen} />
      </Result>
    </ToolCard>
  );
}

export function AiHub() {
  // 1 / 2 / 3: us tool ka pehla field. Typing ke dauran band.
  useEffect(() => {
    const target = { 1: "ai-search", 2: "ai-budget", 3: "ai-cmp-0" };
    function onKey(e) {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        isTyping(e.target) ||
        !target[e.key]
      )
        return;
      const el = document.getElementById(target[e.key]);
      if (el) {
        e.preventDefault();
        el.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="space-y-4">
      <p className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
        Jump to a tool: <Kbd>1</Kbd> <Kbd>2</Kbd> <Kbd>3</Kbd>
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <SmartSearch />
        <BudgetAdvisor />
        <div className="lg:col-span-2">
          <AiCompare />
        </div>
      </div>
    </div>
  );
}
