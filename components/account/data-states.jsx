import { Skeleton } from "@/components/ui/skeleton";

export function LoadingList() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
    </div>
  );
}

export function LoadError() {
  return (
    <p role="alert" className="rounded-lg border border-destructive/40 p-4 text-sm">
      We could not load this right now. Please refresh and try again.
    </p>
  );
}
