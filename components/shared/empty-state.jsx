import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Props pehle jaise: icon, title, description, href, actionLabel.
// Optional naye props: secondaryHref + secondaryLabel (doosra, halka button).
export function EmptyState({
  icon: Icon,
  title,
  description,
  href,
  actionLabel,
  secondaryHref,
  secondaryLabel,
}) {
  return (
    <div className="[perspective:1000px]">
      <div className="group relative grid place-items-center overflow-hidden rounded-3xl border border-dashed px-6 py-20 text-center transition-all duration-300 [transform-style:preserve-3d] hover:border-primary/40 hover:bg-muted/30 motion-safe:md:hover:[transform:rotateX(1.5deg)_rotateY(-2deg)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 size-56 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
        />

        <span className="relative grid size-16 place-items-center">
          {/* soft ping ring behind the icon */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl bg-primary/15 motion-safe:animate-ping [animation-duration:3s]"
          />
          <span className="relative grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary shadow-md shadow-primary/10 transition-transform duration-300 motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:rotate-6 motion-safe:group-hover:scale-110">
            <Icon className="size-8" />
          </span>
        </span>

        <h2 className="relative mt-5 text-xl font-extrabold">{title}</h2>
        <p className="relative mt-2 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>

        {(href || secondaryHref) && (
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            {href && (
              <Link
                href={href}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "group/cta relative overflow-hidden shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25 active:scale-[0.97]",
                )}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/cta:translate-x-[400%]"
                />
                <span className="relative z-10">{actionLabel}</span>
              </Link>
            )}
            {secondaryHref && secondaryLabel && (
              <Link
                href={secondaryHref}
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "transition-all hover:-translate-y-0.5 active:scale-[0.97]",
                )}
              >
                {secondaryLabel}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
