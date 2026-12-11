"use client";

import { useRef, useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

// Keyboard-friendly 1-5 star radio group.
// Radio group ke asli qaide: Tab se sirf ek baar group mein aate hain, phir Arrow keys (aur Home/End) se rating badalti hai.
export function RatingInput({ value, onChange, disabled, id }) {
  const refs = useRef([]);
  const [hover, setHover] = useState(0);
  const shown = hover || value || 0;

  function onKeyDown(e) {
    const current = value || 0;
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp")
      next = Math.min(5, (current || 0) + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown")
      next = Math.max(1, (current || 2) - 1);
    else if (e.key === "Home") next = 1;
    else if (e.key === "End") next = 5;
    if (next === null) return;
    e.preventDefault();
    onChange(next);
    refs.current[next - 1]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label="Rating"
      id={id}
      className="flex gap-1"
      onMouseLeave={() => setHover(0)}
      onKeyDown={onKeyDown}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          ref={(el) => (refs.current[n - 1] = el)}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          // Roving tabindex: chuni hui star (ya kuch chuna na ho to pehli) hi Tab ka thikana hai.
          tabIndex={value === n || (!value && n === 1) ? 0 : -1}
          disabled={disabled}
          onClick={() => onChange(n)}
          onMouseEnter={() => !disabled && setHover(n)}
          className="rounded p-0.5 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring enabled:hover:scale-110 enabled:active:scale-90 motion-reduce:transition-none motion-reduce:enabled:hover:scale-100 disabled:opacity-60"
        >
          <Star
            className={cn(
              "size-6 transition-colors",
              n <= shown
                ? "fill-amber-400 text-amber-400"
                : "text-muted-foreground",
            )}
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
