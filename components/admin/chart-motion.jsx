"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { formatPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

const label = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

// Bar chart: viewport mein aane par bars neeche se ugte hain; hover/focus par us din ki detail.
// `daily`: [{ date, revenue, orders }] — sab plain data (server se aata hai).
export function BarsChart({ daily, maxRevenue }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(null);
  const max = Math.max(1, maxRevenue || 0);
  const cur = active !== null ? daily[active] : null;
  return (
    <div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
          {[0, 1, 2, 3].map((g) => (
            <span key={g} className="border-t border-foreground/10" />
          ))}
        </div>
        <ul className="relative flex h-40 items-end gap-[3%]" aria-label={`Daily revenue for the last ${daily.length} days`} onPointerLeave={() => setActive(null)}>
          {daily.map((x, i) => {
            const h = x.revenue > 0 ? Math.max(4, (x.revenue / max) * 100) : 2;
            return (
              <li key={x.date} className="flex h-full flex-1 items-end">
                <button
                  type="button"
                  aria-label={`${label(x.date)}: ${formatPrice(x.revenue)}${x.orders != null ? `, ${x.orders} orders` : ""}`}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="group/bar flex h-full w-full items-end focus-visible:outline-none"
                >
                  <motion.span
                    initial={reduce ? false : { scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.6, delay: reduce ? 0 : i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                    style={{ height: `${h}%`, transformOrigin: "bottom" }}
                    className={cn(
                      "block w-full rounded-t-md transition-all duration-200 group-hover/bar:brightness-110 group-focus-visible/bar:ring-2 group-focus-visible/bar:ring-ring",
                      x.revenue > 0 ? "bg-primary" : "bg-muted",
                      active === i && "-translate-y-0.5 shadow-lg",
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-2 flex min-h-5 items-center justify-between text-[11px] text-muted-foreground" aria-live="polite">
        {cur ? (
          <span className="font-semibold text-foreground">
            {label(cur.date)}: {formatPrice(cur.revenue)}{cur.orders != null && <span className="font-normal text-muted-foreground"> ({cur.orders} orders)</span>}
          </span>
        ) : (
          <>
            <span aria-hidden="true">{label(daily[0].date)}</span>
            <span aria-hidden="true">{label(daily[daily.length - 1].date)}</span>
          </>
        )}
      </div>
    </div>
  );
}

// Meter bar: dikhne par chaudai tak bharti hai.
export function GrowBar({ pct }) {
  const reduce = useReducedMotion();
  return (
    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <motion.div
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        style={{ width: `${pct}%`, transformOrigin: "left" }}
        className="h-full rounded-full bg-primary"
      />
    </div>
  );
}
