"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { formatDate } from "@/lib/utils/format";
import { listMyNotifications, markNotificationRead } from "@/services/firebase/account";

export function NotificationsClient() {
  const { user } = useAuth();
  const { status, data, reload } = useOwnData(() => listMyNotifications(user.uid), [user.uid]);
  if (status === "loading") return <LoadingList />;
  if (status === "error") return <LoadError />;
  if (data.length === 0) return <EmptyState icon={Bell} title="No notifications" description="Order, warranty, repair and support updates will show up here." />;

  async function open(n) {
    if (!n.read) {
      try { await markNotificationRead(n.id); reload(); } catch { /* ignore */ }
    }
  }

  return (
    <ul className="space-y-2">
      {data.map((n) => {
        const body = (
          <>
            <p className={n.read ? "text-sm" : "text-sm font-semibold"}>{!n.read && <span className="mr-2 inline-block size-2 rounded-full bg-primary" aria-label="Unread" />}{n.title}</p>
            <p className="text-sm text-muted-foreground">{n.body}</p>
            <p className="mt-1 text-xs text-muted-foreground">{n.createdAt ? formatDate(n.createdAt) : ""}</p>
          </>
        );
        return (
          <li key={n.id} className="rounded-lg border p-3">
            {n.link ? <Link href={n.link} onClick={() => open(n)} className="block">{body}</Link> : <button type="button" className="block w-full text-left" onClick={() => open(n)}>{body}</button>}
          </li>
        );
      })}
    </ul>
  );
}
