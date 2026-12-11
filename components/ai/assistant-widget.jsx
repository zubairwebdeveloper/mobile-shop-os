"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Bot, Eraser, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AI_DISCLAIMER, ProductMiniList } from "@/components/ai/product-mini";
import { postAi } from "@/lib/ai/client";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { withBase } from "@/lib/tenant/path-mode";
import { useBase } from "@/providers/tenant-provider";
import { cn } from "@/lib/utils";

const MODES = {
  shop: {
    label: "Shop help",
    path: "assistant",
    hello:
      "Hi! Tell me your budget or what you need and I'll suggest phones from our catalog.",
  },
  support: {
    label: "Support",
    path: "support",
    hello:
      "Hi! Ask about delivery, warranty, payment or your orders (sign in to see your own orders).",
  },
};

// Sirf sawal ke misaal: click par ye sawal assistant ko bheja jata hai.
const STARTERS = {
  shop: [
    "Best camera phone under Rs. 100,000",
    "A phone with great battery life",
  ],
  support: [
    "How does the warranty work?",
    "What delivery options do you have?",
  ],
};

function Dots() {
  const reduce = useReducedMotion();
  return (
    <div
      role="status"
      aria-label="Assistant is thinking"
      className="flex w-fit items-center gap-1 rounded-xl bg-muted px-3 py-3"
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="size-1.5 rounded-full bg-muted-foreground"
          animate={
            reduce ? undefined : { y: [0, -4, 0], opacity: [0.5, 1, 0.5] }
          }
          transition={
            reduce
              ? undefined
              : { duration: 0.8, repeat: Infinity, delay: i * 0.15 }
          }
        />
      ))}
    </div>
  );
}

export function AssistantWidget() {
  const reduce = useReducedMotion();
  const base = useBase();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("shop");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [chats, setChats] = useState({ shop: [], support: [] });
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const messages = chats[mode];

  useEffect(() => {
    endRef.current?.scrollIntoView({
      block: "end",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [messages, busy, open, reduce]);

  // Khulte hi (aur jawab aane ke baad) sawal wali box par focus.
  useEffect(() => {
    if (open && !busy) inputRef.current?.focus();
  }, [open, mode, busy]);

  // Esc band karta hai; Alt+A kholta/band karta hai.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && open) setOpen(false);
      else if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyA") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const push = (m, msg) => setChats((c) => ({ ...c, [m]: [...c[m], msg] }));

  async function submit(raw) {
    const value = raw.trim();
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
      const payload = {
        messages: history
          .slice(-8)
          .map((m) => ({ role: m.role, text: m.text })),
      };
      const data = await postAi(MODES[current].path, payload, { token });
      push(current, {
        role: "model",
        text: data.reply,
        productIds: data.productIds ?? [],
        handoff: data.handoff,
      });
    } catch (err) {
      push(current, { role: "model", text: err.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  function send(e) {
    e.preventDefault();
    submit(text);
  }

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.div
            key="fab"
            initial={reduce ? false : { opacity: 0, scale: 0.8, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, scale: 0.8 }}
            className="fixed right-4 bottom-20 z-40 md:bottom-4"
          >
            {!reduce && (
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-ping rounded-full bg-primary/25 [animation-duration:2.5s]"
              />
            )}
            <Button
              type="button"
              size="lg"
              onClick={() => setOpen(true)}
              className="group/fab relative overflow-hidden rounded-full shadow-lg transition-transform duration-200 hover:-translate-y-0.5 active:scale-95"
              aria-label="Open AI assistant (Alt+A)"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/fab:scale-x-100"
              />
              <span className="relative flex items-center gap-2">
                <Bot className="size-5 transition-transform duration-300 group-hover/fab:-rotate-12 group-hover/fab:scale-110" />{" "}
                Ask AI
              </span>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.section
            key="panel"
            role="dialog"
            aria-label="AI assistant"
            initial={reduce ? false : { opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col overflow-hidden border bg-background shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[24rem] sm:rounded-2xl"
          >
            <header className="relative flex items-center justify-between gap-2 border-b bg-gradient-to-r from-primary/10 to-transparent p-3">
              <div
                className="flex gap-1"
                role="group"
                aria-label="Assistant mode"
              >
                {Object.entries(MODES).map(([key, m]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={mode === key}
                    onClick={() => setMode(key)}
                    className={cn(
                      "relative isolate rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      mode === key
                        ? "text-primary-foreground"
                        : "hover:bg-muted",
                    )}
                  >
                    {mode === key && (
                      <motion.span
                        layoutId={reduce ? undefined : "ai-mode-pill"}
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 -z-10 rounded-full bg-primary"
                      />
                    )}
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={busy}
                    onClick={() => setChats((c) => ({ ...c, [mode]: [] }))}
                    aria-label="Clear this chat"
                    className="group/cl"
                  >
                    <Eraser className="size-4 transition-transform duration-300 group-hover/cl:-rotate-12 group-hover/cl:scale-110" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  className="group/x"
                >
                  <X className="size-4 transition-transform duration-300 group-hover/x:rotate-90" />
                </Button>
              </div>
            </header>

            <div
              className="min-h-48 flex-1 space-y-3 overflow-y-auto p-3 text-sm"
              aria-live="polite"
            >
              <p className="flex gap-2 rounded-xl bg-muted p-3">
                <Sparkles
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-primary"
                />
                <span>{MODES[mode].hello}</span>
              </p>
              {messages.length === 0 && (
                <div className="flex flex-wrap gap-2" aria-label="Try asking">
                  {STARTERS[mode].map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={busy}
                      onClick={() => submit(s)}
                      className="group/st inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-left text-xs font-medium text-muted-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/5 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      {s}
                      <ArrowRight className="size-3 shrink-0 transition-transform duration-300 group-hover/st:translate-x-1" />
                    </button>
                  ))}
                </div>
              )}
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={
                    reduce
                      ? false
                      : { opacity: 0, y: 10, x: m.role === "user" ? 10 : -10 }
                  }
                  animate={{ opacity: 1, y: 0, x: 0 }}
                  transition={{ duration: 0.25 }}
                  className={cn("flex", m.role === "user" && "justify-end")}
                >
                  <div
                    className={cn(
                      "max-w-[90%] rounded-xl p-3",
                      m.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : m.error
                          ? "bg-destructive/10 text-destructive"
                          : "bg-muted",
                    )}
                  >
                    <p className="whitespace-pre-wrap">{m.text}</p>
                    {m.productIds?.length > 0 && (
                      <ProductMiniList ids={m.productIds} />
                    )}
                    {m.handoff && (
                      <a
                        href={withBase(base, "/contact")}
                        className="group/ct mt-2 inline-flex items-center gap-1 text-xs font-semibold"
                      >
                        <span className="relative">
                          Contact our team
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-0.5 left-0 h-px w-full bg-current transition-transform duration-300 group-hover/ct:scale-x-0"
                          />
                        </span>
                        <ArrowRight className="size-3 transition-transform duration-300 group-hover/ct:translate-x-1" />
                      </a>
                    )}
                  </div>
                </motion.div>
              ))}
              {busy && <Dots />}
              <div ref={endRef} />
            </div>

            <form onSubmit={send} className="flex gap-2 border-t p-3">
              <Input
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={500}
                placeholder="Type your question"
                aria-label="Your message"
                disabled={busy}
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Send"
                disabled={busy || !text.trim()}
                className="group/snd transition-transform duration-200 hover:-translate-y-0.5 active:scale-95"
              >
                <Send className="size-4 transition-transform duration-300 group-hover/snd:translate-x-0.5 group-hover/snd:-translate-y-0.5" />
              </Button>
            </form>
            <p className="flex items-center justify-between gap-2 px-3 pb-2 text-[11px] text-muted-foreground">
              <span>{AI_DISCLAIMER}</span>
              <span className="hidden shrink-0 sm:inline">
                <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">
                  Alt
                </kbd>
                +
                <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">
                  A
                </kbd>
              </span>
            </p>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
