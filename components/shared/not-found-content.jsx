"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpen, Flame, Headphones, Search, SearchX, ShoppingBag, Sparkles } from "lucide-react";
import { HomeLink } from "@/components/shared/home-link";
import { buttonVariants } from "@/components/ui/button";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";

const LINKS = [
  { path: "/shop", label: "Shop", text: "Browse every phone", icon: ShoppingBag, key: "s" },
  { path: "/deals", label: "Deals", text: "Biggest savings first", icon: Flame, key: "d" },
  { path: "/finder", label: "Phone finder", text: "Match by budget", icon: Search, key: "f" },
  { path: "/ai", label: "AI advisor", text: "Ask in your own words", icon: Sparkles, key: "a" },
  { path: "/blog", label: "Blog", text: "Guides and tips", icon: BookOpen, key: "b" },
  { path: "/contact", label: "Contact", text: "Talk to the shop", icon: Headphones, key: "c" },
];

function typing(e) {
  const t = e.target;
  return t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName);
}

// 404 ka andar ka hissa: tairta hua 404, madad ke raaste, shortcuts (S D F A B C), Alt+Left wapas.
export function NotFoundContent() {
  const base = useBase();
  const router = useRouter();
  const reduce = useReducedMotion();

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
      const hit = LINKS.find((l) => l.key === e.key.toLowerCase());
      if (hit) router.push(withBase(base, hit.path));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [base, router]);

  const float = reduce ? {} : { animate: { y: [0, -8, 0] }, transition: { duration: 4, repeat: Infinity, ease: "easeInOut" } };

  return (
    <div className="relative mx-auto max-w-2xl">
      <span aria-hidden className="pointer-events-none absolute left-1/2 top-0 size-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

      <motion.span
        {...float}
        className="relative mx-auto grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary"
      >
        <SearchX className="size-8" aria-hidden="true" />
      </motion.span>

      <motion.p
        initial={reduce ? false : { opacity: 0, scale: 0.9, rotateX: -25 }}
        animate={{ opacity: 1, scale: 1, rotateX: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ transformPerspective: 800 }}
        className="relative mt-6 font-display text-7xl font-bold text-gradient-brand sm:text-8xl"
      >
        404
      </motion.p>
      <h1 className="relative mt-3 text-2xl font-extrabold">Page not found</h1>
      <p className="relative mx-auto mt-2 max-w-md text-muted-foreground">
        This page does not exist or has been moved. Check the link, or pick one of the places below.
      </p>

      <div className="relative mt-7 flex flex-wrap justify-center gap-3">
        <HomeLink className={cn(buttonVariants({ size: "lg" }), "group/home")}>
          <ArrowLeft className="transition-transform duration-300 group-hover/home:-translate-x-1" /> Back to home
        </HomeLink>
        <button
          type="button"
          onClick={() => router.back()}
          className={cn(buttonVariants({ size: "lg", variant: "outline" }), "group/bk")}
        >
          <span className="relative">
            Go back
            <span aria-hidden className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/bk:scale-x-100" />
          </span>
        </button>
      </div>

      <ul className="relative mt-10 grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-3" aria-label="Helpful pages">
        {LINKS.map(({ path, label, text, icon: Icon, key }, i) => (
          <motion.li
            key={path}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.25 + i * 0.05 }}
          >
            <Link
              href={withBase(base, path)}
              className="group/l flex items-center gap-3 rounded-xl border bg-card p-3 outline-none transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition-transform duration-300 group-hover/l:-rotate-6 group-hover/l:scale-110"><Icon className="size-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{label}</span>
                <span className="block truncate text-xs text-muted-foreground">{text}</span>
              </span>
              <kbd className="hidden rounded border bg-background px-1 text-[10px] font-medium uppercase text-muted-foreground sm:inline">{key}</kbd>
              <ArrowRight className="size-4 shrink-0 text-primary transition-transform duration-300 group-hover/l:translate-x-1" aria-hidden="true" />
            </Link>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
