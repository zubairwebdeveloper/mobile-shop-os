"use client";

import { useState } from "react";
import Link from "next/link";
import { Smartphone } from "lucide-react";
import { useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: {
    tile: "size-8",
    icon: "size-4",
    first: "text-[15px]",
    rest: "text-[9px]",
  },
  md: {
    tile: "size-9",
    icon: "size-5",
    first: "text-[17px]",
    rest: "text-[10px]",
  },
  lg: {
    tile: "size-11",
    icon: "size-6",
    first: "text-[21px]",
    rest: "text-[11px]",
  },
};

// Shop ka naam/logo tenant branding se (har shop ka apna). Naam ka pehla lafz bara, baqi chhota accent line mein.
// Naye optional props: size ("sm" | "md" | "lg"), showText (false = sirf icon, jaise collapsed sidebar mein).
export function Logo({
  className,
  onClick,
  onDark = false,
  size = "md",
  showText = true,
}) {
  const site = useSite();
  const [imgFailed, setImgFailed] = useState(false);
  const homeHref = withBase(site.base, "/");
  const name = (site.shortName || site.name || "").trim();
  const [first, ...rest] = name.split(/\s+/);
  const s = SIZES[size] ?? SIZES.md;
  const showImage = site.logo && !imgFailed;

  return (
    <Link
      href={homeHref}
      onClick={onClick}
      aria-label={`${name} home`}
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none",
        onDark && "text-white",
        className,
      )}
    >
      {/* mark: tilts on hover, a light sweep crosses it; tap squeezes it */}
      <span className="[perspective:300px]">
        <span
          className={cn(
            "relative grid place-items-center overflow-hidden rounded-xl shadow-soft transition-all duration-300 [transform-style:preserve-3d] group-hover:shadow-lg group-hover:shadow-primary/25 motion-safe:group-hover:[transform:rotateX(8deg)_rotateY(-12deg)_scale(1.06)] motion-safe:group-active:scale-95",
            s.tile,
            showImage
              ? "bg-white"
              : onDark
                ? "bg-primary text-white"
                : "bg-brand-dark text-white dark:bg-primary",
          )}
        >
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={site.logo}
              alt=""
              className="size-full object-contain"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <Smartphone
              className={cn(
                "transition-transform duration-300 motion-safe:group-hover:-rotate-6",
                s.icon,
              )}
            />
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[400%]"
          />
        </span>
      </span>

      {showText && (
        <span className="relative flex flex-col leading-none">
          <span
            className={cn(
              "font-display font-bold tracking-[0.12em] uppercase transition-colors duration-300",
              s.first,
              !onDark && "group-hover:text-primary",
            )}
          >
            {first}
          </span>
          {rest.length > 0 && (
            <span
              className={cn(
                "mt-0.5 font-display font-medium tracking-[0.42em] text-accent uppercase",
                s.rest,
              )}
            >
              {rest.join(" ")}
            </span>
          )}
          <span
            aria-hidden="true"
            className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100"
          />
        </span>
      )}
    </Link>
  );
}
