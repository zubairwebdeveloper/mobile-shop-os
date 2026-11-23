"use client";

import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, ShoppingBag, Smartphone, User } from "lucide-react";
import { useSelector } from "react-redux";
import { useAuth } from "@/features/auth/auth-provider";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

// Sirf mobile par neeche tab bar: Wishlist/Account jaise links header mein mobile par chhupe hote hain.
export function MobileTabBar() {
  const base = useBase();
  const pathname = usePathname();
  const ready = useHydrated();
  const { user } = useAuth();
  const cart = useSelector((s) => (ready && s.cart.hydrated ? s.cart.items.reduce((n, i) => n + i.qty, 0) : 0));
  const wish = useSelector((s) => (ready && s.wishlist.hydrated ? s.wishlist.ids.length : 0));
  const signedIn = ready && !!user;

  const tabs = [
    { label: "Home", href: withBase(base, "/"), icon: Home, match: (p) => p === "/" || (base !== "" && p === base) },
    { label: "Shop", href: "/shop", icon: Smartphone, match: (p) => p.startsWith("/shop") || p.startsWith("/product") || p.startsWith("/categories") || p.startsWith("/brands") },
    { label: "Cart", href: "/cart", icon: ShoppingBag, count: cart, match: (p) => p.startsWith("/cart") || p.startsWith("/checkout") },
    { label: "Wishlist", href: "/account/wishlist", icon: Heart, count: wish, match: (p) => p.startsWith("/account/wishlist") },
    { label: signedIn ? "Account" : "Sign in", href: signedIn ? "/account/profile" : withBase(base, "/login"), icon: User, match: (p) => (p.startsWith("/account") && !p.startsWith("/account/wishlist")) || p === "/login" || p === `${base}/login` },
  ];

  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map(({ label, href, icon: Icon, count, match }) => {
          const active = match(pathname ?? "");
          return (
            <li key={label}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                aria-label={count ? `${label} (${count})` : label}
                className={cn("relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset", active ? "text-primary" : "text-muted-foreground hover:text-foreground")}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {count > 0 && (
                    <span aria-hidden="true" className="absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-4 font-bold text-primary-foreground">{count > 99 ? "99+" : count}</span>
                  )}
                </span>
                {label}
                {active && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
