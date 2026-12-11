"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  closeTicketAction,
  replyTicketAction,
} from "@/app/admin/support-actions";
import { TICKET_LABELS } from "@/lib/shop/ticket-status";
import { formatDate } from "@/lib/utils/format";

const MAX = 1000;
const VISIBLE_MESSAGES = 3;

function Ticket({ t, editable }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const messages = t.messages ?? [];
  const hidden = showAll ? 0 : Math.max(0, messages.length - VISIBLE_MESSAGES);
  const visible = hidden ? messages.slice(-VISIBLE_MESSAGES) : messages;
  const needsReply =
    t.status !== "closed" && messages.at(-1)?.from === "customer";

  // try/finally: server action throw kare to bhi buttons "busy" mein atke nahi rehte.
  async function run(fn, input, ok) {
    setBusy(true);
    try {
      const res = await fn(input);
      if (!res?.ok)
        return toast.error(res?.error ?? "Something went wrong. Try again.");
      toast.success(ok);
      router.refresh();
      return true;
    } catch {
      toast.error("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function reply() {
    const message = text.trim();
    if (message.length < 2) return toast.error("Write a reply first.");
    if (
      await run(replyTicketAction, { ticketId: t.id, message }, "Reply sent.")
    )
      setText("");
  }

  function close() {
    // Band hone ke baad is ticket par jawab nahi diya ja sakta, is liye ek baar poochho.
    if (
      !window.confirm(
        `Close ${t.reference}? You will not be able to reply to it afterwards.`,
      )
    )
      return;
    run(closeTicketAction, { ticketId: t.id }, "Ticket closed.");
  }

  const meta = [
    t.reference,
    t.customerName || "Customer",
    t.category,
    t.orderReference && `Order ${t.orderReference}`,
    t.createdAt ? formatDate(t.createdAt) : "",
  ].filter(Boolean);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          {t.subject}
          <span className="flex items-center gap-2">
            {needsReply && (
              <span className="text-xs font-semibold text-destructive">
                Needs reply
              </span>
            )}
            <Badge variant={t.status === "open" ? "destructive" : "secondary"}>
              {TICKET_LABELS[t.status] ?? t.status}
            </Badge>
          </span>
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {meta.join(" · ")}
          {t.email && (
            <>
              {" · "}
              <a
                href={`mailto:${t.email}`}
                className="break-all hover:text-foreground hover:underline"
              >
                {t.email}
              </a>
            </>
          )}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {hidden > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setShowAll(true)}
          >
            Show {hidden} earlier message{hidden === 1 ? "" : "s"}
          </Button>
        )}
        <ul className="space-y-2" aria-label="Conversation">
          {visible.map((m, i) => (
            <li
              key={i}
              className={
                m.from === "customer"
                  ? "mr-8 rounded-lg bg-muted p-3 text-sm"
                  : "ml-8 rounded-lg border border-primary/30 p-3 text-sm"
              }
            >
              <p className="mb-0.5 text-xs font-semibold">
                {m.from === "customer" ? "Customer" : "Staff"}
                {m.at ? ` · ${formatDate(m.at)}` : ""}
              </p>
              <p className="whitespace-pre-wrap break-words">{m.text}</p>
            </li>
          ))}
        </ul>
        {editable && t.status !== "closed" && (
          <div className="space-y-2">
            <label htmlFor={`sr-${t.id}`} className="sr-only">
              Reply
            </label>
            <Textarea
              id={`sr-${t.id}`}
              rows={2}
              maxLength={MAX}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Ctrl/Cmd + Enter se jawab bhej do.
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !busy) {
                  e.preventDefault();
                  reply();
                }
              }}
              placeholder="Write a reply. Press Ctrl+Enter to send."
              disabled={busy}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={busy || text.trim().length < 2}
                onClick={reply}
              >
                {busy && <Loader2 className="size-4 animate-spin" />} Send reply
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={close}
              >
                Close ticket
              </Button>
              <span
                className={
                  "ml-auto text-xs tabular-nums " +
                  (text.length >= MAX - 50
                    ? "text-destructive"
                    : "text-muted-foreground")
                }
              >
                {text.length} / {MAX}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SupportAdminClient({ tickets, editable }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");

  const counts = useMemo(() => {
    const c = {};
    for (const t of tickets) c[t.status] = (c[t.status] ?? 0) + 1;
    return c;
  }, [tickets]);

  // Khule hue (open) tickets sab se upar, baqi ka order wahi.
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return tickets
      .filter(
        (t) =>
          (filter === "all" || t.status === filter) &&
          (!needle ||
            `${t.subject} ${t.reference} ${t.customerName ?? ""} ${t.email ?? ""} ${t.orderReference ?? ""}`
              .toLowerCase()
              .includes(needle)),
      )
      .map((t, i) => ({ t, i }))
      .sort(
        (a, b) =>
          (a.t.status === "open" ? 0 : 1) - (b.t.status === "open" ? 0 : 1) ||
          a.i - b.i,
      )
      .map(({ t }) => t);
  }, [tickets, q, filter]);

  if (tickets.length === 0)
    return (
      <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        No tickets yet. Customer questions from the Help page will show up here.
      </p>
    );

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="relative sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search subject, customer, order..."
            aria-label="Search tickets"
            className="pl-9"
          />
        </div>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter by status"
        >
          <Button
            type="button"
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All ({tickets.length})
          </Button>
          {Object.keys(counts).map((s) => (
            <Button
              key={s}
              type="button"
              size="sm"
              variant={filter === s ? "default" : "outline"}
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
            >
              {TICKET_LABELS[s] ?? s} ({counts[s]})
            </Button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No tickets match your search or filter.
        </p>
      ) : (
        <ul className="space-y-4">
          {shown.map((t) => (
            <li key={t.id}>
              <Ticket t={t} editable={editable} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
