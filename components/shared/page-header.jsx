import Link from "next/link";
import { HomeLink } from "@/components/shared/home-link";
import { ChevronRight, Home } from "lucide-react";

const crumbLink =
  "rounded-md px-1 py-0.5 transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none";

// Props pehle jaise: title, description, crumbs, children.
// Optional naye props: eyebrow (title ke upar chhota label), icon (title ke sath ek lucide icon component).
export function PageHeader({
  title,
  description,
  crumbs = [],
  children,
  eyebrow,
  icon: Icon,
}) {
  return (
    <div className="relative isolate overflow-hidden border-b bg-[radial-gradient(60%_100%_at_20%_0%,rgb(37_99_235/0.08),transparent)]">
      {/* faint grid + soft glow, purely decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(128_128_128/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(128_128_128/0.07)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(60%_90%_at_20%_0%,black,transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-primary/10 blur-[90px]"
      />

      <div className="container-page py-10 sm:py-14">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
        >
          <HomeLink
            className={`group/h inline-flex items-center gap-1 ${crumbLink}`}
          >
            <Home
              className="size-3.5 transition-transform group-hover/h:-translate-y-0.5"
              aria-hidden="true"
            />
            Home
          </HomeLink>
          {crumbs.map((c) => (
            <span key={c.label} className="flex items-center gap-1">
              <ChevronRight className="size-3.5" aria-hidden="true" />
              {c.href ? (
                <Link href={c.href} className={crumbLink}>
                  {c.label}
                </Link>
              ) : (
                <span
                  aria-current="page"
                  className="rounded-md bg-primary/10 px-2 py-0.5 font-semibold text-foreground"
                >
                  {c.label}
                </span>
              )}
            </span>
          ))}
        </nav>

        {eyebrow && (
          <p className="font-display mb-2 text-xs font-semibold tracking-widest text-primary uppercase">
            {eyebrow}
          </p>
        )}

        <div className="flex items-center gap-3 sm:gap-4">
          {Icon && (
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary shadow-md shadow-primary/10 sm:size-14">
              <Icon className="size-5 sm:size-7" aria-hidden="true" />
            </span>
          )}
          <h1 className="text-3xl font-extrabold sm:text-4xl lg:text-5xl">
            {title}
          </h1>
        </div>

        {/* short accent bar under the title */}
        <span
          aria-hidden="true"
          className="mt-4 block h-1 w-14 rounded-full bg-primary"
        />

        {description && (
          <p className="mt-4 max-w-2xl text-muted-foreground sm:text-lg">
            {description}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
