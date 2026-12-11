"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, Heart, Menu, Phone, User } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { setMobileNavOpen } from "@/store/slices/ui-slice";
import { MAIN_NAV } from "@/lib/constants/navigation";
import { useBase, useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAuth } from "@/features/auth/auth-provider";
import { Logo } from "@/components/shared/logo";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const ROW =
  "flex min-h-12 items-center gap-3 rounded-xl px-3 font-heading text-base font-semibold transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function MobileNav() {
  const SITE = useSite();
  const base = useBase();
  const dispatch = useDispatch();
  const open = useSelector((state) => state.ui.mobileNavOpen);
  const pathname = usePathname();
  const close = () => dispatch(setMobileNavOpen(false));

  const ready = useHydrated();
  const { user } = useAuth();
  const signedIn = ready && !!user;
  const wishCount = useSelector((s) =>
    ready && s.wishlist.hydrated ? s.wishlist.ids.length : 0,
  );
  const compareCount = useSelector((s) =>
    ready && s.comparison.hydrated
      ? s.comparison.slots.filter(Boolean).length
      : 0,
  );

  // Header mein ye teen icons phone par chhupe hain, isliye yahan milte hain.
  const personal = [
    {
      label: "Compare",
      href: "/compare",
      icon: GitCompareArrows,
      count: compareCount,
    },
    {
      label: "Wishlist",
      href: "/account/wishlist",
      icon: Heart,
      count: wishCount,
    },
    {
      label: signedIn ? "My account" : "Sign in",
      href: signedIn ? "/account/profile" : "/login",
      icon: User,
      count: 0,
    },
  ];

  const phone = String(SITE.contact?.phone ?? "");
  const tel = phone.replace(/[^\d+]/g, "");

  return (
    <Sheet
      open={open}
      onOpenChange={(value) => dispatch(setMobileNavOpen(value))}
    >
      <SheetTrigger
        aria-label="Open menu"
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon" }),
          "size-11 lg:hidden",
        )}
      >
        <Menu className="size-5" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader className="border-b pb-4">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SheetDescription className="sr-only">
            Browse {SITE.shortName} sections
          </SheetDescription>
          <Logo onClick={close} />
        </SheetHeader>

        <div className="flex flex-1 flex-col overflow-y-auto px-3 py-3">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {MAIN_NAV.map((item, i) => {
              const href = withBase(base, item.href);
              const active =
                pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={item.href}
                  href={href}
                  onClick={close}
                  aria-current={active ? "page" : undefined}
                  style={{
                    animationDelay: `${i * 40}ms`,
                    animationFillMode: "backwards",
                  }}
                  className={cn(
                    ROW,
                    "relative motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-2 motion-safe:duration-300",
                    active && "bg-muted text-primary",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <nav
            aria-label="Your account"
            className="mt-4 flex flex-col gap-1 border-t pt-4"
          >
            {personal.map(({ label, href, icon: Icon, count }) => {
              const full = withBase(base, href);
              const active =
                pathname === full || pathname.startsWith(`${full}/`);
              return (
                <Link
                  key={label}
                  href={full}
                  onClick={close}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    ROW,
                    "text-muted-foreground hover:text-foreground",
                    active && "bg-muted text-primary",
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {count > 0 && (
                    <span
                      aria-label={`${count} items`}
                      className="grid min-w-6 place-items-center rounded-full bg-primary px-1.5 text-xs leading-6 font-bold text-primary-foreground"
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {phone && (
          <div className="border-t p-4 text-sm text-muted-foreground">
            <p className="font-semibold text-foreground">Need help?</p>
            <a
              href={tel ? `tel:${tel}` : undefined}
              className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-lg font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Phone className="size-4 text-primary" aria-hidden="true" />
              {phone}
            </a>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
