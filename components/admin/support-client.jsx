"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { closeTicketAction, replyTicketAction } from "@/app/admin/support-actions";
import { TICKET_LABELS } from "@/lib/shop/ticket-status";
import { formatDate } from "@/lib/utils/format";

function Ticket({ t, editable }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(fn, input, ok) {
    setBusy(true);
    const res = await fn(input);
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(ok);
    router.refresh();
    return true;
  }

  async function reply() {
    const message = text.trim();
    if (message.length < 2) return toast.error("Write a reply first.");
    if (await run(replyTicketAction, { ticketId: t.id, message }, "Reply sent.")) setText("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          {t.subject}
          <Badge variant={t.status === "open" ? "destructive" : "secondary"}>{TICKET_LABELS[t.status] ?? t.status}</Badge>
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {t.reference} · {t.customerName || "Customer"} {t.email && `(${t.email})`} · {t.category}{t.orderReference && ` · Order ${t.orderReference}`} · {t.createdAt ? formatDate(t.createdAt) : ""}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="space-y-2" aria-label="Conversation">
          {t.messages.map((m, i) => (
            <li key={i} className={m.from === "customer" ? "mr-8 rounded-lg bg-muted p-3 text-sm" : "ml-8 rounded-lg border border-primary/30 p-3 text-sm"}>
              <p className="mb-0.5 text-xs font-semibold">{m.from === "customer" ? "Customer" : "Staff"}{m.at ? ` · ${formatDate(m.at)}` : ""}</p>
              <p className="whitespace-pre-wrap">{m.text}</p>
            </li>
          ))}
        </ul>
        {editable && t.status !== "closed" && (
          <div className="space-y-2">
            <label htmlFor={`sr-${t.id}`} className="sr-only">Reply</label>
            <Textarea id={`sr-${t.id}`} rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} disabled={busy} />
            <div className="flex gap-2">
              <Button type="button" size="sm" disabled={busy} onClick={reply}>Send reply</Button>
              <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => run(closeTicketAction, { ticketId: t.id }, "Ticket closed.")}>Close</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SupportAdminClient({ tickets, editable }) {
  if (tickets.length === 0) return <p className="text-sm text-muted-foreground">No tickets yet.</p>;
  return <ul className="space-y-4">{tickets.map((t) => <li key={t.id}><Ticket t={t} editable={editable} /></li>)}</ul>;
}
