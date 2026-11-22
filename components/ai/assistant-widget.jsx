"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AI_DISCLAIMER, ProductMiniList } from "@/components/ai/product-mini";
import { postAi } from "@/lib/ai/client";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { cn } from "@/lib/utils";

const MODES = {
  shop: { label: "Shop help", path: "assistant", hello: "Hi! Tell me your budget or what you need and I'll suggest phones from our catalog." },
  support: { label: "Support", path: "support", hello: "Hi! Ask about delivery, warranty, payment or your orders (sign in to see your own orders)." },
};

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("shop");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [chats, setChats] = useState({ shop: [], support: [] });
  const endRef = useRef(null);
  const messages = chats[mode];

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const push = (m, msg) => setChats((c) => ({ ...c, [m]: [...c[m], msg] }));

  async function send(e) {
    e.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    const current = mode;
    const history = [...chats[current], { role: "user", text: value }];
    push(current, { role: "user", text: value });
    setText("");
    setBusy(true);
    try {
      let token;
      if (current === "support" && isFirebaseConfigured) {
        token = await getFirebaseAuth().currentUser?.getIdToken();
      }
      // Server ko sirf role + text jata hai (aakhri 8), product cards nahi.
      const payload = { messages: history.slice(-8).map((m) => ({ role: m.role, text: m.text })) };
      const data = await postAi(MODES[current].path, payload, { token });
      push(current, { role: "model", text: data.reply, productIds: data.productIds ?? [], handoff: data.handoff });
    } catch (err) {
      push(current, { role: "model", text: err.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!open && (
        <Button type="button" size="lg" onClick={() => setOpen(true)} className="fixed right-4 bottom-20 z-40 rounded-full md:bottom-4 shadow-lg" aria-label="Open AI assistant">
          <Bot className="size-5" /> Ask AI
        </Button>
      )}
      {open && (
        <section
          role="dialog"
          aria-label="AI assistant"
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col border bg-background shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[24rem] sm:rounded-2xl"
        >
          <header className="flex items-center justify-between gap-2 border-b p-3">
            <div className="flex gap-1" role="group" aria-label="Assistant mode">
              {Object.entries(MODES).map(([key, m]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={mode === key}
                  onClick={() => setMode(key)}
                  className={cn("rounded-full px-3 py-1 text-xs font-semibold", mode === key ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X className="size-4" />
            </Button>
          </header>

          <div className="min-h-48 flex-1 space-y-3 overflow-y-auto p-3 text-sm" aria-live="polite">
            <p className="rounded-xl bg-muted p-3">{MODES[mode].hello}</p>
            {messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" && "justify-end")}>
                <div className={cn("max-w-[90%] rounded-xl p-3", m.role === "user" ? "bg-primary text-primary-foreground" : m.error ? "bg-destructive/10 text-destructive" : "bg-muted")}>
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.productIds?.length > 0 && <ProductMiniList ids={m.productIds} />}
                  {m.handoff && (
                    <a href="/contact" className="mt-2 inline-block text-xs font-semibold underline">Contact our team</a>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <p className="flex items-center gap-2 text-muted-foreground" role="status">
                <Loader2 className="size-4 animate-spin" /> Thinking...
              </p>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={send} className="flex gap-2 border-t p-3">
            <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Type your question" aria-label="Your message" disabled={busy} />
            <Button type="submit" size="icon" aria-label="Send" disabled={busy || !text.trim()}>
              <Send className="size-4" />
            </Button>
          </form>
          <p className="px-3 pb-2 text-[11px] text-muted-foreground">{AI_DISCLAIMER}</p>
        </section>
      )}
    </>
  );
}
