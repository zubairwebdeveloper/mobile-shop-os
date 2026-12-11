import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BackToTop, BrandMark, MarketingNav as Nav } from "@/components/saas/marketing-nav";

export const BRAND = "Zubair Shop Cloud";

export function MarketingNav() {
  return <Nav brand={BRAND} />;
}

// Underline + sliding arrow (sirf CSS).
function FooterLink({ href, children, plain }) {
  const cls = "group/f inline-flex items-center gap-1 transition-colors hover:text-foreground";
  const inner = (
    <>
      <span className="relative">
        {children}
        <span aria-hidden="true" className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/f:scale-x-100" />
      </span>
      <ArrowRight aria-hidden="true" className="size-3 -translate-x-1 opacity-0 transition-all duration-200 group-hover/f:translate-x-0 group-hover/f:opacity-100" />
    </>
  );
  return plain ? <a href={href} className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>;
}

export function MarketingFooter() {
  return (
    <footer className="mt-24 border-t bg-muted/40">
      <div className="container-page flex flex-col items-start justify-between gap-6 py-10 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <BrandMark brand={BRAND} />
          <p className="max-w-xs text-sm text-muted-foreground">Storefront, orders, inventory, warranties and repairs for mobile shops, in one place.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <FooterLink plain href="/#features">Features</FooterLink>
          <FooterLink plain href="/#pricing">Pricing</FooterLink>
          <FooterLink href="/signup">Create a shop</FooterLink>
          <FooterLink href="/login">Owner sign in</FooterLink>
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
      <BackToTop />
    </div>
  );
}
