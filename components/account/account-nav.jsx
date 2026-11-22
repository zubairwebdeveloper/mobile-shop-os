"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/reviews", label: "Reviews" },
  { href: "/account/warranty", label: "Warranty" },
  { href: "/account/repairs", label: "Repairs" },
  { href: "/account/trade-in", label: "Trade-in" },
  { href: "/account/support", label: "Support" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/profile", label: "Profile" },
];

export function AccountNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="mb-8 flex gap-2 overflow-x-auto pb-1">
      {LINKS.map((l) => {
        const active = l.href === "/account" ? pathname === "/account" : pathname === l.href || pathname.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors",
              active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
