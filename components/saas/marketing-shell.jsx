import Link from "next/link";
import { Smartphone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const BRAND = "Zubair Shop Cloud";

function BrandMark({ className }) {
  return (
    <Link href="/" aria-label={`${BRAND} home`} className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand-dark text-white shadow-soft transition-transform group-hover:-rotate-6 dark:bg-primary">
        <Smartphone className="size-5" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[17px] font-bold tracking-[0.12em] uppercase">Zubair</span>
        <span className="mt-0.5 font-display text-[10px] font-medium tracking-[0.42em] text-accent uppercase">Shop Cloud</span>
      </span>
    </Link>
  );
}

export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <BrandMark />
        <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium md:flex">
          <a href="/#features" className="text-muted-foreground transition-colors hover:text-foreground">Features</a>
          <a href="/#how" className="text-muted-foreground transition-colors hover:text-foreground">How it works</a>
          <a href="/#pricing" className="text-muted-foreground transition-colors hover:text-foreground">Pricing</a>
          <a href="/#faq" className="text-muted-foreground transition-colors hover:text-foreground">FAQ</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "hidden sm:inline-flex")}>Owner sign in</Link>
          <Link href="/signup" className={buttonVariants()}>Start free trial</Link>
        </div>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="mt-24 border-t bg-muted/40">
      <div className="container-page flex flex-col items-start justify-between gap-6 py-10 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <BrandMark />
          <p className="max-w-xs text-sm text-muted-foreground">Storefront, orders, inventory, warranties and repairs for mobile shops, in one place.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <a href="/#features" className="hover:text-foreground">Features</a>
          <a href="/#pricing" className="hover:text-foreground">Pricing</a>
          <Link href="/signup" className="hover:text-foreground">Create a shop</Link>
          <Link href="/login" className="hover:text-foreground">Owner sign in</Link>
        </nav>
      </div>
      <p className="border-t py-4 text-center text-xs text-muted-foreground">© {new Date().getUTCFullYear()} {BRAND}</p>
    </footer>
  );
}

export function MarketingShell({ children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <MarketingNav />
      <main id="main" className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  );
}
