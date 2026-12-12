"use client";

import { useState } from "react";
import { Check, Clock, Copy, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const ICONS = { phone: Phone, email: Mail, address: MapPin, hours: Clock };

function Row({ row, index }) {
  const reduce = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const Icon = ICONS[row.icon] ?? Phone;

  async function copy() {
    try {
      await navigator.clipboard.writeText(row.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard block ho to chup chaap */
    }
  }

  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: 0.08 + index * 0.07 }}
      className="group flex items-start gap-4 rounded-xl p-2 transition-colors hover:bg-muted/50"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{row.label}</p>
        <p className="break-words text-sm text-muted-foreground">{row.value}</p>
        {(row.href || row.copyable) && (
          <div className="mt-1.5 flex flex-wrap gap-3 text-xs font-medium">
            {row.href && (
              <a
                href={row.href}
                target={row.external ? "_blank" : undefined}
                rel={row.external ? "noopener noreferrer" : undefined}
                className="group/l inline-flex items-center gap-1 text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="relative">
                  {row.action}
                  <span aria-hidden className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/l:scale-x-100" />
                </span>
                {row.external && <ExternalLink className="size-3 transition-transform group-hover/l:translate-x-0.5" aria-hidden="true" />}
              </a>
            )}
            {row.copyable && (
              <button type="button" onClick={copy} className="inline-flex items-center gap-1 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                {copied ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            )}
          </div>
        )}
      </div>
    </motion.li>
  );
}

// rows: [{ icon: "phone"|"email"|"address"|"hours", label, value, href?, action?, external?, copyable? }]
// Icon ke naam string hain taake server page se pass ho sakein (function props nahi ja sakte).
export function ContactInfo({ rows, className }) {
  return (
    <ul className={cn("space-y-1", className)}>
      {rows.map((r, i) => (
        <Row key={r.label} row={r} index={i} />
      ))}
    </ul>
  );
}
