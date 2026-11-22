"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { accountAction } from "@/lib/account/client";
import { TICKET_LABELS } from "@/lib/shop/ticket-status";
import { TICKET_CATEGORIES, ticketCreateSchema } from "@/lib/validations/account";
import { whatsAppLink } from "@/lib/whatsapp";
import { useSite } from "@/providers/tenant-provider";
import { formatDate } from "@/lib/utils/format";
import { listMyTickets } from "@/services/firebase/account";

function NewTicketForm({ orderReference, onCreated }) {
  const site = useSite();
  const WHATSAPP_NUMBER = site.whatsapp;
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(ticketCreateSchema),
    defaultValues: { subject: "", category: orderReference ? "order" : "other", orderReference, message: "" },
  });

  async function onSubmit(values) {
    try {
      await accountAction("ticket-create", { ...values, orderReference: values.orderReference || undefined });
      toast.success("Ticket sent. We will reply here.");
      reset({ subject: "", category: "other", orderReference: "", message: "" });
      onCreated();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <Card className="h-fit">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className="text-base">New support ticket</CardTitle>
          <CardDescription>Replies appear here and in your notifications.</CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            <Controller name="category" control={control} render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="tk-cat">Topic</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                  <SelectTrigger id="tk-cat"><SelectValue /></SelectTrigger>
                  <SelectContent>{TICKET_CATEGORIES.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            )} />
            <Controller name="orderReference" control={control} render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="tk-order">Order reference (optional)</FieldLabel>
                <Input {...field} value={field.value ?? ""} id="tk-order" disabled={isSubmitting} />
              </Field>
            )} />
            <Controller name="subject" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="tk-subject">Subject</FieldLabel>
                <Input {...field} id="tk-subject" maxLength={100} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Controller name="message" control={control} render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="tk-msg">Message</FieldLabel>
                <Textarea {...field} id="tk-msg" rows={4} maxLength={1000} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )} />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />} Send ticket
            </Button>
            {WHATSAPP_NUMBER && (
              <a className="text-center text-xs font-semibold text-primary hover:underline" href={whatsAppLink(WHATSAPP_NUMBER, `Hello ${site.name}, I need help.`)} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="mr-1 inline size-3.5" /> Or chat on WhatsApp
              </a>
            )}
          </FieldGroup>
        </CardContent>
      </form>
    </Card>
  );
}

function TicketCard({ ticket, onChanged }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action, body, ok) {
    setBusy(true);
    try {
      await accountAction(action, body);
      if (ok) toast.success(ok);
      onChanged();
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    const message = text.trim();
    if (message.length < 2) return toast.error("Please write a message.");
    if (await run("ticket-reply", { ticketId: ticket.id, message })) setText("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          {ticket.subject}
          <Badge variant={ticket.status === "answered" ? "mint" : "secondary"}>{TICKET_LABELS[ticket.status] ?? ticket.status}</Badge>
        </CardTitle>
        <p className="text-xs text-muted-foreground">{ticket.reference} · {ticket.createdAt ? formatDate(ticket.createdAt) : ""}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="space-y-2" aria-label="Conversation">
          {ticket.messages.map((m, i) => (
            <li key={i} className={m.from === "customer" ? "ml-6 rounded-lg bg-muted p-3 text-sm" : "mr-6 rounded-lg border border-primary/30 p-3 text-sm"}>
              <p className="mb-0.5 text-xs font-semibold">{m.from === "customer" ? "You" : "Zubair Mobile"}{m.at ? ` · ${formatDate(m.at)}` : ""}</p>
              <p className="whitespace-pre-wrap">{m.text}</p>
            </li>
          ))}
        </ul>
        {ticket.status !== "closed" && (
          <div className="space-y-2">
            <label htmlFor={`rp-${ticket.id}`} className="sr-only">Reply</label>
            <Textarea id={`rp-${ticket.id}`} rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} disabled={busy} placeholder="Write a reply" />
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={send} disabled={busy}>Reply</Button>
              <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => run("ticket-close", { ticketId: ticket.id }, "Ticket closed.")}>Close ticket</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SupportClient() {
  const { user } = useAuth();
  const orderRef = useSearchParams().get("order") ?? "";
  const { status, data, reload } = useOwnData(() => listMyTickets(user.uid), [user.uid]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div>
        {status === "loading" && <LoadingList />}
        {status === "error" && <LoadError />}
        {status === "ready" && (
          <ul className="space-y-4">
            {data.length === 0 && <li className="text-sm text-muted-foreground">No tickets yet.</li>}
            {data.map((t) => <li key={t.id}><TicketCard ticket={t} onChanged={reload} /></li>)}
          </ul>
        )}
      </div>
      <NewTicketForm key={orderRef} orderReference={orderRef} onCreated={reload} />
    </div>
  );
}
