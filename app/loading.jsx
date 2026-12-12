import { Skeleton } from "@/components/ui/skeleton";

// Stagger ke saath ek ke baad ek shimmer. Shakal asli home page jaisi: hero, stats strip, products ki qatar.
const d = (i) => ({ animationDelay: `${i * 80}ms` });

export default function Loading() {
  return (
    <div
      className="container-page space-y-14 py-16"
      role="status"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-4">
          <Skeleton className="h-6 w-40 rounded-full" style={d(0)} />
          <Skeleton className="h-14 w-full max-w-md" style={d(1)} />
          <Skeleton className="h-14 w-4/5 max-w-sm" style={d(2)} />
          <Skeleton className="h-5 w-full max-w-lg" style={d(3)} />
          <Skeleton className="h-5 w-3/4 max-w-md" style={d(4)} />
          <div className="flex gap-3 pt-4">
            <Skeleton className="h-12 w-36 rounded-xl" style={d(5)} />
            <Skeleton className="h-12 w-36 rounded-xl" style={d(6)} />
          </div>
        </div>
        <Skeleton
          className="mx-auto aspect-[4/5] w-full max-w-sm rounded-3xl"
          style={d(3)}
        />
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" style={d(i + 7)} />
        ))}
      </div>

      {/* Products ki qatar */}
      <div className="space-y-4" aria-hidden="true">
        <Skeleton className="h-7 w-48" style={d(11)} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton
                className="aspect-square w-full rounded-2xl"
                style={d(i + 12)}
              />
              <Skeleton className="h-4 w-3/4" style={d(i + 12)} />
              <Skeleton className="h-4 w-1/3" style={d(i + 13)} />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading the shop, please wait</span>
    </div>
  );
}
