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
    if (!uid) return;
    try {
      return watchUnreadCount(uid, setCount, () => setCount(0));
    } catch {
      return undefined;
    }
  }, [uid]);

  if (!uid) return null;
  return (
    <Link href="/account/notifications" aria-label={count ? `Notifications (${count} unread)` : "Notifications"} className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative hidden sm:inline-flex")}>
      <Bell className="size-[18px]" />
      {count > 0 && (
        <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 grid min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] leading-[18px] font-bold text-primary-foreground">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
