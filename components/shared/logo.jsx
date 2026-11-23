"use client";

import Link from "next/link";
import { Smartphone } from "lucide-react";
import { useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";

// Shop ka naam/logo tenant branding se (har shop ka apna). Naam ka pehla lafz bara, baqi chhota accent line mein.
export function Logo({ className, onClick, onDark = false }) {
  const site = useSite();
  const homeHref = withBase(site.base, "/");
  const name = (site.shortName || site.name || "").trim();
  const [first, ...rest] = name.split(/\s+/);
  return (
    <Link
      href={homeHref}
      onClick={onClick}
      aria-label={`${name} home`}
      className={cn("group inline-flex items-center gap-2.5", onDark && "text-white", className)}
    >
      {site.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={site.logo} alt="" className="size-9 rounded-xl bg-white object-contain" referrerPolicy="no-referrer" />
      ) : (
        <span
          className={cn(
            "grid size-9 place-items-center rounded-xl text-white shadow-soft transition-transform group-hover:-rotate-6",
            onDark ? "bg-primary" : "bg-brand-dark dark:bg-primary",
          )}
        >
          <Smartphone className="size-5" />
        </span>
      )}
      <span className="flex flex-col leading-none">
        <span className="font-display text-[17px] font-bold tracking-[0.12em] uppercase">{first}</span>
        {rest.length > 0 && (
          <span className="mt-0.5 font-display text-[10px] font-medium tracking-[0.42em] text-accent uppercase">{rest.join(" ")}</span>
        )}
      </span>
    </Link>
  );
}
