import { Skeleton } from "@/components/ui/skeleton";

// Static shell jo prerender hota hai; asli app (Redux store ke saath) uske baad stream hoti hai.
// Server component: no client JS. Pulse is switched off for reduced motion.
export function AppShellFallback() {
  return (
    <div
      className="flex min-h-dvh flex-col motion-reduce:[&_.animate-pulse]:animate-none"
      role="status"
      aria-busy="true"
      aria-label="Loading ZUBAIR MOBILE"
    >
      {/* announcement bar */}
      <div className="h-11 bg-brand-dark" />

      {/* header */}
      <div className="border-b">
        <div className="container-page flex h-16 items-center gap-4">
          <Skeleton className="size-9 rounded-xl" />
          <Skeleton className="h-5 w-28" />
          <div className="ml-8 hidden items-center gap-3 lg:flex">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-14" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Skeleton className="hidden h-10 w-44 rounded-xl sm:block" />
            <Skeleton className="size-10 rounded-xl" />
            <Skeleton className="size-10 rounded-xl" />
          </div>
        </div>
      </div>

      <div className="container-page flex-1 py-10 sm:py-16">
        {/* hero */}
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <Skeleton className="h-6 w-48 rounded-full" />
            <Skeleton className="h-12 w-full max-w-md sm:h-14" />
            <Skeleton className="h-12 w-4/5 max-w-sm sm:h-14" />
            <Skeleton className="h-5 w-full max-w-lg" />
            <Skeleton className="h-5 w-3/5 max-w-sm" />
            <div className="flex gap-3 pt-3">
              <Skeleton className="h-11 w-36 rounded-xl" />
              <Skeleton className="h-11 w-32 rounded-xl" />
            </div>
          </div>
          <Skeleton className="mx-auto aspect-square w-full max-w-sm rounded-3xl sm:aspect-[4/5]" />
        </div>

        {/* product row */}
        <div className="mt-16 hidden sm:block">
          <Skeleton className="mb-6 h-8 w-56" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-3 rounded-3xl border p-4">
                <Skeleton className="aspect-square w-full rounded-2xl" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <span className="sr-only">Loading...</span>
    </div>
  );
}
