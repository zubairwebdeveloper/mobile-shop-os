"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search, SearchX, X } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Aam topics: click par search lag jati hai (koi nayi baat nahi likhi, sirf filter).
const TOPICS = ["Warranty", "Delivery", "Returns", "Payment", "Support"];

function typing(e) {
  const t = e.target;
  return t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName);
}

function Mark({ text, term }) {
  if (!term) return text;
  const i = String(text).toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-primary/20 px-0.5 text-foreground">{text.slice(i, i + term.length)}</mark>
      {text.slice(i + term.length)}
    </>
  );
}

// Search + topic chips + sab kholo/band karo. Shortcuts: / search, Esc saaf.
export function FaqList({ faqs }) {
  const reduce = useReducedMotion();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("faq-0");
  const input = useRef(null);

  const needle = q.trim();
  const list = useMemo(() => {
    const n = needle.toLowerCase();
    return faqs.map((f, i) => ({ ...f, i })).filter((f) => !n || `${f.q} ${f.a}`.toLowerCase().includes(n));
  }, [faqs, needle]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "/" && !typing(e)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Search lagne par pehla match khul jaye.
  useEffect(() => {
    if (needle && list.length) setOpen(`faq-${list[0].i}`);
  }, [needle]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <label className="relative block">
          <span className="sr-only">Search questions</span>
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && (setQ(""), e.currentTarget.blur())}
            placeholder="Search questions"
            className="h-12 w-full rounded-2xl border bg-card pl-10 pr-10 text-sm shadow-sm outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring"
          />
          {q ? (
            <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border bg-muted px-1.5 text-[10px] text-muted-foreground sm:block">/</kbd>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Quick topics</span>
          {TOPICS.map((t) => {
            const on = needle.toLowerCase() === t.toLowerCase();
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => setQ(on ? "" : t)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium outline-none transition-all focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:-translate-y-0.5",
                  on ? "border-transparent bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {t}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground" aria-live="polite">
          <span>{needle ? `${list.length} of ${faqs.length} questions` : `${faqs.length} question${faqs.length === 1 ? "" : "s"}`}</span>
          {list.length > 1 && (
            <button type="button" onClick={() => setOpen("")} className="underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              Collapse all
            </button>
          )}
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardContent>
          {list.length === 0 ? (
            <div className="px-2 py-10 text-center">
              <span className="mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-muted"><SearchX className="size-6 text-muted-foreground/60" aria-hidden="true" /></span>
              <p className="font-semibold">No question matches “{needle}”</p>
              <p className="mt-1 text-sm text-muted-foreground">Try another word, or contact the shop and we will answer directly.</p>
              <button type="button" onClick={() => setQ("")} className="mt-4 rounded-full border px-4 py-1.5 text-sm font-medium hover:bg-muted">Show all questions</button>
            </div>
          ) : (
            <Accordion type="single" collapsible value={open} onValueChange={setOpen}>
              {list.map((f, n) => (
                <motion.div
                  key={f.q}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(n, 6) * 0.04 }}
                >
                  <AccordionItem value={`faq-${f.i}`} className="group/item">
                    <AccordionTrigger className="relative hover:no-underline">
                      <span className="relative">
                        <Mark text={f.q} term={needle} />
                        <span aria-hidden className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover/item:scale-x-100" />
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="leading-7"><Mark text={f.a} term={needle} /></AccordionContent>
                  </AccordionItem>
                </motion.div>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
