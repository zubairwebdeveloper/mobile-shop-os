import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Har skeleton block thori der se pulse shuru karta hai (stagger), reduced motion mein pulse band.
const sk = (delay = 0) => ({ style: { animationDelay: `${delay}ms` } });
const calm = "motion-reduce:animate-none";

function ProductCardSkeleton({ i }) {
  return (
    <div
      // chhoti screens par kam cards, badi par zyada (layout jump nahi hota)
      className={cn(
        "space-y-3 rounded-2xl border p-3",
        i >= 2 && "hidden sm:block",
        i >= 4 && "sm:hidden lg:block",
      )}
    >
      <Skeleton
        className={cn("aspect-[4/5] w-full rounded-xl", calm)}
        {...sk(i * 90)}
      />
      <Skeleton className={cn("h-3 w-1/3", calm)} {...sk(i * 90 + 60)} />
      <Skeleton className={cn("h-5 w-4/5", calm)} {...sk(i * 90 + 120)} />
      <div className="flex items-center justify-between gap-3 pt-1">
        <Skeleton className={cn("h-6 w-24", calm)} {...sk(i * 90 + 180)} />
        <Skeleton
          className={cn("size-9 rounded-full", calm)}
          {...sk(i * 90 + 220)}
        />
      </div>
    </div>
  );
}

function ListRowSkeleton({ i }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border p-4">
      <Skeleton
        className={cn("size-14 shrink-0 rounded-xl", calm)}
        {...sk(i * 90)}
      />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className={cn("h-4 w-1/2", calm)} {...sk(i * 90 + 60)} />
        <Skeleton className={cn("h-3 w-3/4", calm)} {...sk(i * 90 + 120)} />
      </div>
      <Skeleton
        className={cn("hidden h-8 w-20 rounded-full sm:block", calm)}
        {...sk(i * 90 + 180)}
      />
    </div>
  );
}

// Dynamic route ke params resolve hone tak instant shell. `variant`: "grid" (default), "detail" ya "list".
export function PageSkeleton({ variant = "grid" }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading page">
      {/* same spacing as PageHeader, so nothing jumps when the real header arrives */}
      <div className="border-b">
        <div className="container-page space-y-4 py-10 sm:py-14">
          <Skeleton className={cn("h-4 w-48", calm)} />
          <Skeleton
            className={cn("h-10 w-72 max-w-full sm:h-12", calm)}
            {...sk(80)}
          />
          <Skeleton
            className={cn("h-1 w-14 rounded-full", calm)}
            {...sk(140)}
          />
          <Skeleton className={cn("h-5 w-full max-w-xl", calm)} {...sk(200)} />
        </div>
      </div>

      <div className="container-page py-10">
        {variant === "detail" ? (
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="space-y-3">
              <Skeleton
                className={cn("aspect-[5/6] w-full rounded-3xl", calm)}
              />
              <div className="grid grid-cols-4 gap-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton
                    key={i}
                    className={cn("aspect-square rounded-xl", calm)}
                    {...sk(i * 80)}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-5">
              <Skeleton className={cn("h-5 w-40", calm)} />
              <Skeleton className={cn("h-12 w-4/5", calm)} {...sk(80)} />
              <div className="flex items-center gap-3">
                <Skeleton className={cn("h-9 w-40", calm)} {...sk(140)} />
                <Skeleton
                  className={cn("h-6 w-20 rounded-full", calm)}
                  {...sk(180)}
                />
              </div>
              <Skeleton className={cn("h-24 w-full", calm)} {...sk(220)} />
              <div className="flex gap-3">
                <Skeleton
                  className={cn("h-12 w-48 rounded-full", calm)}
                  {...sk(260)}
                />
                <Skeleton
                  className={cn("size-12 rounded-full", calm)}
                  {...sk(300)}
                />
              </div>
              <Skeleton className={cn("h-48 w-full", calm)} {...sk(340)} />
            </div>
          </div>
        ) : variant === "list" ? (
          <div className="mx-auto max-w-3xl space-y-3">
            {Array.from({ length: 6 }, (_, i) => (
              <ListRowSkeleton key={i} i={i} />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <ProductCardSkeleton key={i} i={i} />
            ))}
          </div>
        )}
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  );
}
