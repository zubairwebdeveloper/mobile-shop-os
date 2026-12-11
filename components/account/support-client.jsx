"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Inbox,
  Loader2,
  MessageCircle,
  Search,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { accountAction } from "@/lib/account/client";
import { TICKET_LABELS } from "@/lib/shop/ticket-status";
import {
  TICKET_CATEGORIES,
  ticketCreateSchema,
} from "@/lib/validations/account";
import { whatsAppLink } from "@/lib/whatsapp";
import { useSite } from "@/providers/tenant-provider";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils/format";
import { listMyTickets } from "@/services/firebase/account";

const FILTERS = [
  ["all", "All"],
  ["open", "Open"],
  ["answered", "Answered"],
  ["closed", "Closed"],
];

const STATUS_DOT = {
  open: "bg-amber-500",
  answered: "bg-emerald-500",
  closed: "bg-muted-foreground/50",
};

function isTyping(el) {
  if (!el) return false;
  const t = el.tagName;
  return (
    t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable
  );
}

function Kbd({ children }) {
  return (
    <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
      {children}
    </kbd>
  );
}

function NewTicketForm({ orderReference, onCreated }) {
  const site = useSite();
  const reduce = useReducedMotion();
  const WHATSAPP_NUMBER = site.whatsapp;
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(ticketCreateSchema),
    defaultValues: {
      subject: "",
      category: orderReference ? "order" : "other",
      orderReference,
      message: "",
    },
  });
  const [subject, message] = watch(["subject", "message"]);

  async function onSubmit(values) {
    try {
      await accountAction("ticket-create", {
        ...values,
        orderReference: values.orderReference || undefined,
      });
      toast.success("Ticket sent. We will reply here.");
      reset({
        subject: "",
        category: "other",
        orderReference: "",
        message: "",
      });
      onCreated();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div className="h-fit [perspective:1100px] lg:sticky lg:top-24">
      <Card className="relative overflow-hidden transition-all duration-300 [transform-style:preserve-3d] hover:shadow-xl motion-safe:hover:[transform:rotateX(1.5deg)_rotateY(-1.5deg)_translateY(-2px)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full bg-primary/10 blur-3xl"
        />
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                <MessageCircle className="size-4" />
              </span>
              New support ticket
            </CardTitle>
            <CardDescription>
              Replies appear here and in your notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-4">
            <FieldGroup>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="tk-cat">Topic</FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger id="tk-cat">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TICKET_CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c} className="capitalize">
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                name="orderReference"
                control={control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="tk-order">
                      Order reference (optional)
                    </FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="tk-order"
                      disabled={isSubmitting}
                    />
                  </Field>
                )}
              />
              <Controller
                name="subject"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="tk-subject">Subject</FieldLabel>
                    <Input
                      {...field}
                      id="tk-subject"
                      maxLength={100}
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    <FieldDescription className="text-right tabular-nums">
                      {(subject ?? "").length}/100
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="message"
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="tk-msg">Message</FieldLabel>
                    <Textarea
                      {...field}
                      id="tk-msg"
                      rows={4}
                      maxLength={1000}
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    <FieldDescription className="text-right tabular-nums">
                      {(message ?? "").length}/1000
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Button
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  "group/send relative overflow-hidden",
                  !reduce &&
                    "transition-transform duration-200 hover:-translate-y-0.5 active:scale-95",
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/send:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}{" "}
                  Send ticket
                  {!isSubmitting && (
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover/send:translate-x-1.5" />
                  )}
                </span>
              </Button>
              {WHATSAPP_NUMBER && (
                <a
                  className="group/wa text-center text-xs font-semibold text-primary"
                  href={whatsAppLink(
                    WHATSAPP_NUMBER,
                    `Hello ${site.name}, I need help.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="mr-1 inline size-3.5 transition-transform duration-300 group-hover/wa:-rotate-12 group-hover/wa:scale-110" />
                  <span className="relative">
                    Or chat on WhatsApp
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/wa:scale-x-100"
                    />
                  </span>
                </a>
              )}
            </FieldGroup>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}

function TicketCard({ ticket, onChanged, index }) {
  const site = useSite();
  const reduce = useReducedMotion();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(ticket.status !== "closed");
  const listRef = useRef(null);
  const panelId = `tk-panel-${ticket.id}`;
  const count = ticket.messages.length;

  // Naya message aane par conversation neeche tak scroll.
  useEffect(() => {
    if (open && listRef.current)
      listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [open, count]);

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
    if (await run("ticket-reply", { ticketId: ticket.id, message }))
      setText("");
  }

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index, 6) * 0.05,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="[perspective:1000px]"
    >
      <Card className="group/tk transition-all duration-300 [transform-style:preserve-3d] hover:border-primary/40 hover:shadow-lg motion-safe:hover:[transform:rotateX(1deg)_translateY(-2px)]">
        <CardHeader>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((o) => !o)}
            className="flex w-full items-start justify-between gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2 text-base font-semibold leading-snug">
                <span className="relative">
                  {ticket.subject}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover/tk:scale-x-100"
                  />
                </span>
                <Badge
                  variant={ticket.status === "answered" ? "mint" : "secondary"}
                  className="gap-1.5"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full",
                      STATUS_DOT[ticket.status] ?? "bg-muted-foreground/50",
                      ticket.status === "open" && !reduce && "animate-pulse",
                    )}
                  />
                  {TICKET_LABELS[ticket.status] ?? ticket.status}
                </Badge>
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {ticket.reference} ·{" "}
                {ticket.createdAt ? formatDate(ticket.createdAt) : ""} · {count}{" "}
                message{count === 1 ? "" : "s"}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-300",
                open && "rotate-180",
              )}
            />
          </button>
        </CardHeader>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id={panelId}
              key="panel"
              initial={reduce ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduce ? undefined : { height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <CardContent className="space-y-3">
                <ul
                  ref={listRef}
                  className="max-h-80 space-y-2 overflow-y-auto pr-1"
                  aria-label="Conversation"
                >
                  {ticket.messages.map((m, i) => {
                    const mine = m.from === "customer";
                    return (
                      <motion.li
                        key={i}
                        initial={
                          reduce ? false : { opacity: 0, x: mine ? 14 : -14 }
                        }
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.3,
                          delay: Math.min(i, 5) * 0.04,
                        }}
                        className={
                          mine
                            ? "ml-6 rounded-lg bg-muted p-3 text-sm"
                            : "mr-6 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm"
                        }
                      >
                        <p className="mb-0.5 text-xs font-semibold">
                          {mine ? "You" : site.name}
                          {m.at ? ` · ${formatDate(m.at)}` : ""}
                        </p>
                        <p className="whitespace-pre-wrap">{m.text}</p>
                      </motion.li>
                    );
                  })}
                </ul>
                {ticket.status !== "closed" && (
                  <div className="space-y-2">
                    <label htmlFor={`rp-${ticket.id}`} className="sr-only">
                      Reply
                    </label>
                    <Textarea
                      id={`rp-${ticket.id}`}
                      rows={2}
                      maxLength={1000}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                          e.preventDefault();
                          if (!busy) send();
                        }
                      }}
                      disabled={busy}
                      placeholder="Write a reply"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={send}
                        disabled={busy}
                        className={cn(
                          "group/rp",
                          !reduce &&
                            "transition-transform duration-200 hover:-translate-y-0.5 active:scale-95",
                        )}
                      >
                        {busy ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Send className="size-4 transition-transform duration-300 group-hover/rp:-translate-y-0.5 group-hover/rp:translate-x-0.5" />
                        )}{" "}
                        Reply
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          run(
                            "ticket-close",
                            { ticketId: ticket.id },
                            "Ticket closed.",
                          )
                        }
                      >
                        <X className="size-4" /> Close ticket
                      </Button>
                      <span className="ml-auto hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
                        <Kbd>Ctrl</Kbd>+<Kbd>Enter</Kbd> to send · {text.length}
                        /1000
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

export function SupportClient() {
  const { user } = useAuth();
  const reduce = useReducedMotion();
  const orderRef = useSearchParams().get("order") ?? "";
  const { status, data, reload } = useOwnData(
    () => listMyTickets(user.uid),
    [user.uid],
  );
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const searchRef = useRef(null);

  // Shortcuts: "/" search, "N" naya ticket. Typing ke dauran band.
  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "n" || e.key === "N") {
        const el = document.getElementById("tk-subject");
        if (el) {
          e.preventDefault();
          el.scrollIntoView({
            behavior: reduce ? "auto" : "smooth",
            block: "center",
          });
          el.focus({ preventScroll: true });
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reduce]);

  const list = useMemo(
    () => (status === "ready" && Array.isArray(data) ? data : []),
    [status, data],
  );
  const counts = useMemo(() => {
    const c = { all: list.length, open: 0, answered: 0, closed: 0 };
    for (const t of list) if (c[t.status] !== undefined) c[t.status] += 1;
    return c;
  }, [list]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return list.filter((t) => {
      if (filter !== "all" && t.status !== filter) return false;
      if (!needle) return true;
      return [t.subject, t.reference, ...t.messages.map((m) => m.text)].some(
        (s) =>
          String(s ?? "")
            .toLowerCase()
            .includes(needle),
      );
    });
  }, [list, filter, q]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div className="min-w-0">
        {status === "loading" && <LoadingList />}
        {status === "error" && <LoadError />}
        {status === "ready" && (
          <>
            {list.length > 0 && (
              <div className="mb-4 space-y-3">
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <label htmlFor="tk-search" className="sr-only">
                    Search tickets
                  </label>
                  <Input
                    ref={searchRef}
                    id="tk-search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setQ("");
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder="Search your tickets"
                    className="pl-9 pr-10"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
                    <Kbd>/</Kbd>
                  </span>
                </div>
                <div
                  role="tablist"
                  aria-label="Filter tickets"
                  className="flex flex-wrap gap-1.5"
                >
                  {FILTERS.map(([id, label]) => {
                    const active = filter === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFilter(id)}
                        className={cn(
                          "group/f relative isolate rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId={reduce ? undefined : "tk-filter-pill"}
                            transition={{
                              type: "spring",
                              stiffness: 400,
                              damping: 32,
                            }}
                            className="absolute inset-0 -z-10 rounded-full bg-primary"
                          />
                        )}
                        <span className="relative">
                          {label}{" "}
                          <span className="tabular-nums opacity-80">
                            {counts[id]}
                          </span>
                          {!active && (
                            <span
                              aria-hidden="true"
                              className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/f:scale-x-100"
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <ul className="space-y-4">
              {list.length === 0 && (
                <li className="grid place-items-center rounded-2xl border border-dashed p-10 text-center">
                  <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <Inbox className="size-6" />
                  </span>
                  <p className="font-semibold">No tickets yet</p>
                  <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                    Have a question about an order, warranty or repair? Send us
                    a ticket using the form. Press <Kbd>N</Kbd> to start.
                  </p>
                </li>
              )}
              {list.length > 0 && shown.length === 0 && (
                <li className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  No tickets match.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      setFilter("all");
                    }}
                    className="group/cl font-semibold text-primary"
                  >
                    <span className="relative">
                      Clear filters
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/cl:scale-x-100"
                      />
                    </span>
                  </button>
                </li>
              )}
              {shown.map((t, i) => (
                <li key={t.id}>
                  <TicketCard ticket={t} onChanged={reload} index={i} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <NewTicketForm
        key={orderRef}
        orderReference={orderRef}
        onCreated={reload}
      />
    </div>
  );
}
