"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ArrowRight, ArrowUp, Menu, Smartphone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const LINKS = [
  ["features", "Features"],
  ["how", "How it works"],
  ["pricing", "Pricing"],
  ["faq", "FAQ"],
];

export function BrandMark({ brand, className }) {
  return (
    <Link href="/" aria-label={`${brand} home`} className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand-dark text-white shadow-soft transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-105 dark:bg-primary">
        <Smartphone className="size-5" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[17px] font-bold tracking-[0.12em] uppercase">Zubair</span>
        <span className="mt-0.5 font-display text-[10px] font-medium tracking-[0.42em] text-accent uppercase">Shop Cloud</span>
      </span>
    </Link>
  );
}

// Underline + arrow wali nav link. `active` = scrollspy se current section.
function NavLink({ id, label, active, onClick }) {
  return (
    <a
      href={`/#${id}`}
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={cn("group/n relative inline-flex items-center gap-1 py-1 transition-colors", active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
    >
      {label}
      <ArrowRight aria-hidden="true" className="size-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover/n:translate-x-0 group-hover/n:opacity-100" />
      <span aria-hidden="true" className={cn("absolute -bottom-0.5 left-0 h-0.5 w-full origin-left rounded-full bg-primary transition-transform duration-300", active ? "scale-x-100" : "scale-x-0 group-hover/n:scale-x-100")} />
    </a>
  );
}

export function MarketingNav({ brand }) {
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 24, mass: 0.3 });

  useEffect(() => scrollY.on("change", (v) => setScrolled(v > 12)), [scrollY]);

  // Scrollspy: sirf landing page par sections milte hain.
  useEffect(() => {
    const els = LINKS.map(([id]) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.2, 0.6] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <>
      <motion.div aria-hidden="true" style={{ scaleX: reduce ? scrollYProgress : progress }} className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-primary" />
      <header className={cn("sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg transition-shadow duration-300", scrolled && "shadow-md")}>
        <div className={cn("container-page flex items-center justify-between gap-4 transition-all duration-300", scrolled ? "h-14" : "h-16")}>
          <BrandMark brand={brand} />
          <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium md:flex">
            {LINKS.map(([id, label]) => (
              <NavLink key={id} id={id} label={label} active={active === id} />
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "group/l hidden sm:inline-flex")}>
              <span className="relative">
                Owner sign in
                <span aria-hidden="true" className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/l:scale-x-100" />
              </span>
            </Link>
            <Link href="/signup" className={cn(buttonVariants(), "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-95")}>
              <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100" />
              <span className="relative flex items-center gap-1.5">
                Start free trial <ArrowRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-1" />
              </span>
            </Link>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger aria-label="Open menu" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "md:hidden")}>
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle>{brand}</SheetTitle>
                  <SheetDescription>Jump to a section</SheetDescription>
                </SheetHeader>
                <nav aria-label="Mobile" className="flex flex-col gap-4 px-4 text-base font-semibold">
                  {LINKS.map(([id, label]) => (
                    <NavLink key={id} id={id} label={label} active={active === id} onClick={() => setOpen(false)} />
                  ))}
                  <Link href="/login" onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">Owner sign in</Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}

export function BackToTop() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);
  useEffect(() => scrollY.on("change", (v) => setShow(v > 600)), [scrollY]);
  return (
    <motion.button
      type="button"
      aria-label="Back to top"
      initial={false}
      animate={{ opacity: show ? 1 : 0, y: show ? 0 : 16, pointerEvents: show ? "auto" : "none" }}
      whileHover={reduce ? undefined : { y: -3 }}
      onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })}
      className="fixed right-4 bottom-4 z-40 grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg"
    >
      <ArrowUp className="size-5" />
    </motion.button>
  );
}
