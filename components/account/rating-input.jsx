"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

// Keyboard-friendly 1-5 star radio group.
export function RatingInput({ value, onChange, disabled, id }) {
  return (
    <div role="radiogroup" aria-label="Rating" id={id} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          disabled={disabled}
          onClick={() => onChange(n)}
          className="rounded p-0.5 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Star className={cn("size-6", n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
        </button>
      ))}
    </div>
  );
}
