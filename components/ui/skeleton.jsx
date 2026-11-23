import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }) {
  return (
    <div
      data-slot="skeleton"
      className={cn("rounded-lg bg-muted bg-[linear-gradient(110deg,transparent_30%,rgb(255_255_255/0.07)_50%,transparent_70%)] bg-[length:200%_100%] motion-safe:animate-[shimmer_1.6s_linear_infinite]", className)}
      {...props}
    />
  );
}
