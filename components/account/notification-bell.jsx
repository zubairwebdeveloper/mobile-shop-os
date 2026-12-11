"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/auth-provider";
import { watchUnreadCount } from "@/services/firebase/account";

export function NotificationBell() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [count, setCount] = useState(0);

  useEffect(() => {
    // Logout ya user badalne par purani ginti nahi rehni chahiye.
    setCount(0);
    if (!uid) return;
    try {
      return watchUnreadCount(uid, setCount, () => setCount(0));
    } catch {
      return undefined;
    }
  }, [uid]);

  if (!uid) return null;
  return (
    <Link
      href="/account/notifications"
      aria-label={count ? `Notifications (${count} unread)` : "Notifications"}
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "group/bell relative hidden sm:inline-flex",
      )}
    >
      <Bell
        className="size-[18px] origin-top transition-transform duration-300 group-hover/bell:rotate-12 motion-reduce:transition-none"
        aria-hidden="true"
      />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 grid min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] leading-[18px] font-bold text-primary-foreground"
        >
          {/* naye notification par halka ping, reduced motion mein nahi */}
          <span className="absolute inset-0 -z-10 rounded-full bg-primary opacity-60 motion-safe:animate-ping [animation-iteration-count:2]" />
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
