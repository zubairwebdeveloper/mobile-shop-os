"use client";

import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import Link from "next/link";
import { useSelector } from "react-redux";
import { GitCompareArrows, Heart, ShoppingBag, User } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAuth } from "@/features/auth/auth-provider";
import { NotificationBell } from "@/components/account/notification-bell";

function Badge({ count }) {
  if (!count) return null;
  // key=count: har badlav par badge ek baar "pop" karta hai (reduced motion mein CSS animation band).
  return (
    <span
      key={count}
      aria-hidden="true"
      className="absolute -top-0.5 -right-0.5 grid min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] leading-[18px] font-bold text-primary-foreground motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-300"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function HeaderActions() {
  const base = useBase();
  const ready = useHydrated();
  const cartCount = useSelector((s) =>
    ready && s.cart.hydrated ? s.cart.items.reduce((n, i) => n + i.qty, 0) : 0,
  );
  const wishCount = useSelector((s) =>
    ready && s.wishlist.hydrated ? s.wishlist.ids.length : 0,
  );
  const compareCount = useSelector((s) =>
    ready && s.comparison.hydrated
      ? s.comparison.slots.filter(Boolean).length
      : 0,
  );

  const { user } = useAuth();
  const signedIn = ready && !!user;

  // Saare internal links withBase se: shop /shop/<slug> ke andar ho tab bhi 404 na aaye.
  const actions = [
    {
      label: "Compare",
      href: "/compare",
      icon: GitCompareArrows,
      count: compareCount,
      hideOnMobile: true,
    },
    {
      label: "Wishlist",
      href: "/account/wishlist",
      icon: Heart,
      count: wishCount,
      hideOnMobile: true,
    },
    {
      label: "Cart",
      href: "/cart",
      icon: ShoppingBag,
      count: cartCount,
      hideOnMobile: false,
    },
    {
      label: signedIn ? "My account" : "Sign in",
      href: signedIn ? "/account/profile" : "/login",
      icon: User,
      count: 0,
      hideOnMobile: true,
    },
  ];

  return (
    <>
      {signedIn && <NotificationBell />}
      {actions.map(({ label, href, icon: Icon, count, hideOnMobile }) => (
        <Link
          key={label}
          href={withBase(base, href)}
          title={label}
          aria-label={count ? `${label} (${count})` : label}
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            // 44px touch target on phones, compact on larger screens
            "group relative size-11 sm:size-9",
            hideOnMobile && "hidden sm:inline-flex",
          )}
        >
          {/* key=count: icon bumps once when the number changes (e.g. item added to cart) */}
          <span
            key={count}
            className={cn(
              "grid place-items-center transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100",
              count > 0 &&
                "motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:duration-300",
            )}
          >
            <Icon className="size-[18px]" aria-hidden="true" />
          </span>
          <Badge count={count} />
        </Link>
      ))}
    </>
  );
}
