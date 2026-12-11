"use client";

import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { dismissAnnouncement } from "@/store/slices/ui-slice";
import { useSite } from "@/providers/tenant-provider";

export function AnnouncementBar() {
  const dispatch = useDispatch();
  const dismissed = useSelector((state) => state.ui.announcementDismissed);
  const { announcement: a } = useSite();

  if (dismissed || !a?.enabled) return null;

  return (
    <div
      role="region"
      aria-label="Announcement"
      className="relative bg-brand-dark text-white animate-in fade-in duration-500 motion-reduce:animate-none"
    >
      <div className="container-page flex min-h-11 flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 pr-12 pl-4 text-center text-xs sm:text-sm">
        <span className="text-white/85">{a.text}</span>
        {a.ctaLabel && a.ctaHref && (
          <Link
            href={a.ctaHref}
            className="group inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-semibold text-accent transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
          >
            {a.ctaLabel}
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              aria-hidden
            />
          </Link>
        )}
      </div>

      <button
        type="button"
        onClick={() => dispatch(dismissAnnouncement())}
        aria-label="Dismiss announcement"
        className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none sm:right-3"
      >
        <X className="size-4" aria-hidden />
      </button>

      {/* hairline accent along the bottom edge */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />
    </div>
  );
}
