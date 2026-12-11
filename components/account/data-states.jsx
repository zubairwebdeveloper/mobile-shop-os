"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// `count` se skeleton ki tadad badal sakte hain (default 2, jaisa pehle tha).
export function LoadingList({ count = 2 }) {
  return (
    <div
      className="space-y-4"
      role="status"
      aria-busy="true"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-32" />
      ))}
    </div>
  );
}

// `onRetry` do to sirf data dobara mangta hai; na do to page refresh hota hai.
export function LoadError({ onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm"
    >
      <AlertTriangle
        aria-hidden="true"
        className="size-4 shrink-0 text-destructive"
      />
      <p className="min-w-0 flex-1">
        We could not load this right now. Please refresh and try again.
      </p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={onRetry ?? (() => window.location.reload())}
      >
        <RotateCw className="size-4" aria-hidden="true" /> Try again
      </Button>
    </div>
  );
}
