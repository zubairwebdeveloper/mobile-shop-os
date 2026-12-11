import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

// Props pehle jaise. `eyebrow` ab asal mein dikhta hai (pehle accept hota tha, render nahi).
export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel = "View all",
  className,
  id,
}) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-end justify-between gap-4",
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="font-display mb-2 flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
            <span
              aria-hidden="true"
              className="h-0.5 w-6 rounded-full bg-primary"
            />
            {eyebrow}
          </p>
        )}
        <h2
          id={id}
          className="text-2xl font-extrabold tracking-tight sm:text-3xl"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 text-muted-foreground">{description}</p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-full border bg-card/60 px-4 py-2 text-sm font-semibold text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/5 hover:text-primary hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none active:scale-[0.97]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-primary/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[400%]"
          />
          <span className="relative">{linkLabel}</span>
          <ArrowRight
            className="relative size-4 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}
