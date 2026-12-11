"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  Repeat,
  ShieldCheck,
  ShoppingBag,
  Star,
  User,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/orders", label: "Orders", icon: ShoppingBag },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/reviews", label: "Reviews", icon: Star },
  { href: "/account/warranty", label: "Warranty", icon: ShieldCheck },
  { href: "/account/repairs", label: "Repairs", icon: Wrench },
  { href: "/account/trade-in", label: "Trade-in", icon: Repeat },
  { href: "/account/support", label: "Support", icon: LifeBuoy },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
  { href: "/account/profile", label: "Profile", icon: User },
];

export function AccountNav() {
  const pathname = usePathname() ?? "";
  const navRef = useRef(null);

  // Mobile par scroll wali list mein active tab khud beech mein aa jata hai (warna Profile jaise aakhri tab nazar hi nahi aate).
  useEffect(() => {
    const el = navRef.current?.querySelector('[aria-current="page"]');
    if (!el) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label="Account"
      className="mb-8 flex gap-2 overflow-x-auto pb-1 flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/account"
            ? pathname === "/account"
            : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "hover:-translate-y-0.5 hover:bg-muted motion-reduce:hover:translate-y-0",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
