"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { MAIN_NAV } from "@/lib/constants/navigation";
import { Logo } from "@/components/shared/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { HeaderActions } from "@/components/layout/header-actions";
import { SearchDialog } from "@/components/layout/search-dialog";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { MegaMenu } from "@/components/navigation/mega-menu";
import { useBase, useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";

const HOVER_INTENT_MS = 120;

export function Navbar() {
  const site = useSite();
  const base = useBase();
  const pathname = usePathname();
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaPath, setMegaPath] = useState(pathname);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef(null);
  const toggleRef = useRef(null);
  const hoverTimer = useRef(null);

  // Route change par mega menu band (render-time state adjustment, no effect needed).
  if (megaPath !== pathname) {
    setMegaPath(pathname);
    setMegaOpen(false);
  }

  const cancelOpen = () => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };
  // Hover intent: mouse nav ke upar se guzre to menu na jhapke.
  const openSoon = () => {
    cancelOpen();
    hoverTimer.current = setTimeout(() => setMegaOpen(true), HOVER_INTENT_MS);
  };

  useEffect(() => cancelOpen, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!megaOpen) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setMegaOpen(false);
      toggleRef.current?.focus(); // keyboard user ka focus wapas toggle par
    };
    const onClick = (e) =>
      headerRef.current &&
      !headerRef.current.contains(e.target) &&
      setMegaOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [megaOpen]);

  return (
    <header
      ref={headerRef}
      onMouseLeave={() => {
        cancelOpen();
        setMegaOpen(false);
      }}
      className={cn(
        "sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-xl transition-shadow duration-300 motion-reduce:transition-none",
        scrolled && "shadow-sm",
      )}
    >
      <div className="container-page flex h-16 items-center gap-2 lg:gap-8">
        <MobileNav />
        <Logo className="mr-auto lg:mr-0" />

        <nav
          aria-label="Main"
          className="hidden flex-1 items-center gap-1 lg:flex"
        >
          {MAIN_NAV.map((item) => {
            const href = withBase(base, item.href);
            const active = pathname === href || pathname.startsWith(`${href}/`);
            const cls = cn(
              "group/link relative inline-flex items-center gap-1 px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none",
              (active || (item.mega && megaOpen)) && "text-foreground",
            );
            const underline = (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-3 -bottom-px h-0.5 origin-left rounded-full bg-primary transition-transform duration-300 ease-out motion-reduce:transition-none",
                  active
                    ? "scale-x-100"
                    : "scale-x-0 group-hover/link:scale-x-100 group-focus-visible/link:scale-x-100",
                )}
              />
            );

            if (item.mega) {
              return (
                <div
                  key={item.href}
                  className="flex items-center"
                  onMouseEnter={openSoon}
                >
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cls}
                  >
                    {item.label}
                    {underline}
                  </Link>
                  <button
                    ref={toggleRef}
                    type="button"
                    aria-label="Toggle shop menu"
                    aria-expanded={megaOpen}
                    aria-controls="mega-menu"
                    onClick={() => {
                      cancelOpen();
                      setMegaOpen((v) => !v);
                    }}
                    className="-ml-2 rounded-full p-1.5 text-muted-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <ChevronDown
                      className={cn(
                        "size-4 transition-transform motion-reduce:transition-none",
                        megaOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              );
            }
            return (
              <Link
                key={item.href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cls}
              >
                {item.label}
                {underline}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-0.5">
          <SearchDialog />
          <HeaderActions />
          {site.theme !== "noir" && <ThemeToggle />}
        </div>
      </div>

      {megaOpen && (
        <div
          id="mega-menu"
          className="absolute inset-x-0 top-full hidden border-b bg-popover shadow-soft animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none lg:block"
        >
          <div className="container-page">
            <MegaMenu onNavigate={() => setMegaOpen(false)} />
          </div>
        </div>
      )}
    </header>
  );
}
