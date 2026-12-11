"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils/format";
import {
  listMyNotifications,
  markNotificationRead,
} from "@/services/firebase/account";

export function NotificationsClient() {
  const { user } = useAuth();
  const { status, data, reload } = useOwnData(
    () => listMyNotifications(user.uid),
    [user.uid],
  );
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (status === "loading") return <LoadingList />;
  if (status === "error") return <LoadError onRetry={reload} />;
  const items = Array.isArray(data) ? data : [];
  if (items.length === 0)
    return (
      <EmptyState
        icon={Bell}
        title="No notifications"
        description="Order, warranty, repair and support updates will show up here."
      />
    );

  const unread = items.filter((n) => !n.read);
  const shown = filter === "unread" ? items.filter((n) => !n.read) : items;

  async function open(n) {
    if (!n.read) {
      try {
        await markNotificationRead(n.id);
        reload();
      } catch {
        /* ignore */
      }
    }
  }

  async function markAll() {
    if (unread.length === 0 || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await Promise.all(unread.map((n) => markNotificationRead(n.id)));
      reload();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="flex gap-2"
          role="group"
          aria-label="Filter notifications"
        >
          <Button
            type="button"
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All ({items.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filter === "unread" ? "default" : "outline"}
            aria-pressed={filter === "unread"}
            onClick={() => setFilter("unread")}
          >
            Unread ({unread.length})
          </Button>
        </div>
        {unread.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="ml-auto"
            disabled={busy}
            onClick={markAll}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCheck className="size-4" aria-hidden="true" />
            )}{" "}
            Mark all as read
          </Button>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Could not mark them as read. Please try again.
        </p>
      )}

      {shown.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          You are all caught up. No unread notifications.
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((n) => {
            const body = (
              <>
                <p className={n.read ? "text-sm" : "text-sm font-semibold"}>
                  {!n.read && (
                    <>
                      <span
                        aria-hidden="true"
                        className="mr-2 inline-block size-2 rounded-full bg-primary"
                      />
                      <span className="sr-only">Unread: </span>
                    </>
                  )}
                  {n.title}
                </p>
                <p className="text-sm text-muted-foreground">{n.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {n.createdAt ? formatDate(n.createdAt) : ""}
                </p>
              </>
            );
            const hit =
              "block w-full rounded-lg p-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
            return (
              <li
                key={n.id}
                className={cn(
                  "rounded-lg border",
                  !n.read && "border-primary/30 bg-primary/5",
                )}
              >
                {n.link ? (
                  <Link href={n.link} onClick={() => open(n)} className={hit}>
                    {body}
                  </Link>
                ) : (
                  <button type="button" className={hit} onClick={() => open(n)}>
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
