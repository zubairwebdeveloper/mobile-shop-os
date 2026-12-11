"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Search } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// UTC mein fixed format: server aur browser ka locale/timezone alag ho to hydration mismatch nahi hota.
function stamp(at) {
  const d = at ? new Date(at) : null;
  if (!d || Number.isNaN(d.getTime())) return { day: "Unknown date", time: "" };
  const iso = d.toISOString();
  return { day: iso.slice(0, 10), time: `${iso.slice(11, 16)} UTC` };
}

export function ActivityList({ rows }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState("all");
  const ref = useRef(null);

  // "/" = search par focus.
  useEffect(() => {
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (e.key === "/" && !(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable))) {
        e.preventDefault();
        ref.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const failedCount = useMemo(() => rows.filter((r) => !r.ok).length, [rows]);
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter((r) => (only === "all" || !r.ok) && (!needle || [r.action, r.target, r.by, r.note].some((x) => String(x ?? "").toLowerCase().includes(needle))));
    const map = new Map();
    for (const r of list) {
      const s = stamp(r.at);
      if (!map.has(s.day)) map.set(s.day, []);
      map.get(s.day).push({ ...r, time: s.time });
    }
    return [...map.entries()];
  }, [rows, q, only]);
  const shown = groups.reduce((n, [, items]) => n + items.length, 0);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">Search activity (press / to focus)</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQ("")} placeholder="Search action, shop or person" className="pl-9" />
        </label>
        <div role="group" aria-label="Filter" className="flex gap-1.5">
          {[["all", `All ${rows.length}`], ["failed", `Failed ${failedCount}`]].map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={only === k}
              onClick={() => setOnly(k)}
              className={cn("rounded-full border px-3 py-1 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5", only === k ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">{shown} of {rows.length} entries</p>

      {groups.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nothing matches. Clear the search or switch to All.</p>
      ) : (
        <div className="space-y-6">
          {groups.map(([day, items]) => (
            <Reveal key={day} y={14}>
              <section aria-label={day}>
                <h2 className="mb-2 text-sm font-bold text-muted-foreground">{day}</h2>
                <ol className="relative space-y-2 border-l pl-5">
                  {items.map((r) => (
                    <li key={r.id} className="group/ev relative rounded-xl border bg-card p-3 text-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                      <span aria-hidden="true" className={cn("absolute top-4 -left-[1.72rem] grid size-4 place-items-center rounded-full bg-background", r.ok ? "text-primary" : "text-destructive")}>
                        {r.ok ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          <span className="font-mono font-semibold">{r.action}</span>
                          {r.target && <> on <span className="font-semibold">{r.target}</span></>}
                          {!r.ok && <span className="ml-2 font-semibold text-destructive">failed{r.note ? ` (${r.note})` : ""}</span>}
                        </span>
                        <span className="text-xs text-muted-foreground">{r.by} - {r.time}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
