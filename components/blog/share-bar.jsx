"use client";

import { useEffect, useState } from "react";
import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

const btn =
  "group inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium outline-none transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring active:scale-95 motion-reduce:hover:translate-y-0";

// Article share: link copy, WhatsApp, aur jahan browser support kare wahan native share. Shortcut: L = link copy.
export function ShareBar({ title, className }) {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);

  useEffect(() => {
    setUrl(window.location.href);
    setCanNative(typeof navigator.share === "function");
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard block ho to chup chaap */
    }
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName)) return;
      if (e.key.toLowerCase() === "l") copy();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const wa = url ? `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` : undefined;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="text-sm font-semibold">Share</span>
      <button type="button" onClick={copy} className={btn}>
        {copied ? <Check className="size-4 text-emerald-500" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
        {copied ? "Link copied" : "Copy link"}
        <kbd className="hidden rounded border bg-background px-1 text-[10px] uppercase text-muted-foreground sm:inline">L</kbd>
      </button>
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" className={btn}>
          <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
        </a>
      )}
      {canNative && (
        <button type="button" onClick={() => navigator.share({ title, url }).catch(() => {})} className={btn}>
          <Share2 className="size-4" aria-hidden="true" /> More
        </button>
      )}
    </div>
  );
}
