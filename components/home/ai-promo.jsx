"use client";

import { useEffect, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  Bot,
  GitCompareArrows,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: MessageSquareText,
    title: "Ask in plain language",
    text: '"Best camera phone under Rs. 150,000?"',
  },
  {
    icon: GitCompareArrows,
    title: "Instant comparisons",
    text: "Side-by-side verdicts on any two phones.",
  },
  {
    icon: Sparkles,
    title: "Budget advice",
    text: "Recommendations that respect your limit.",
  },
];

// Example questions shown in the animated preview (questions only, no product claims).
const PROMPTS = [
  "Best camera phone under Rs. 150,000?",
  "Which of these two phones has better battery life?",
  "Gaming phone with a 120Hz screen under Rs. 100,000?",
];

/* ───────────────────── 3D tilt feature card ───────────────────── */

function FeatureCard({ icon: Icon, title, text, reduce }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 240, damping: 20 });
  const sy = useSpring(y, { stiffness: 240, damping: 20 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-8, 8]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(260px circle at ${gx}% ${gy}%, rgba(255,255,255,0.16), transparent 60%)`;
  const [hovered, setHovered] = useState(false);

  function onMove(e) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  }
  function reset() {
    x.set(0);
    y.set(0);
    setHovered(false);
  }

  return (
    <li
      style={{ perspective: 900 }}
      onPointerMove={onMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={reset}
    >
      <motion.div
        style={
          reduce
            ? undefined
            : { rotateX, rotateY, transformStyle: "preserve-3d" }
        }
        animate={reduce ? undefined : { scale: hovered ? 1.03 : 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="group relative flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur transition-colors will-change-transform hover:border-white/25 hover:bg-white/10"
      >
        <span
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary shadow-lg shadow-primary/30 transition-transform duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110"
          style={reduce ? undefined : { transform: "translateZ(28px)" }}
        >
          <Icon className="size-5" />
        </span>
        <div style={reduce ? undefined : { transform: "translateZ(14px)" }}>
          <p className="font-heading text-sm font-bold">{title}</p>
          <p className="text-sm text-white/65">{text}</p>
        </div>
        {!reduce && (
          <motion.span
            aria-hidden="true"
            style={{ background: glare, opacity: hovered ? 1 : 0 }}
            className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          />
        )}
      </motion.div>
    </li>
  );
}

/* ───────────────── animated example-question preview ───────────────── */

function TypingPreview({ reduce }) {
  const [text, setText] = useState("");

  useEffect(() => {
    if (reduce) {
      setText(PROMPTS[0]);
      return;
    }
    let i = 0;
    let p = 0;
    let dir = 1;
    let t;
    function tick() {
      const full = PROMPTS[p];
      if (dir === 1) {
        i++;
        setText(full.slice(0, i));
        if (i >= full.length) {
          dir = -1;
          t = setTimeout(tick, 1800);
          return;
        }
        t = setTimeout(tick, 45);
      } else {
        i--;
        setText(full.slice(0, Math.max(i, 0)));
        if (i <= 0) {
          dir = 1;
          p = (p + 1) % PROMPTS.length;
          t = setTimeout(tick, 400);
          return;
        }
        t = setTimeout(tick, 22);
      }
    }
    t = setTimeout(tick, 600);
    return () => clearTimeout(t);
  }, [reduce]);

  return (
    // Decorative preview: the real content is in the feature list and heading.
    <div aria-hidden="true" className="mt-8 max-w-lg">
      <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 shadow-lg shadow-black/10 backdrop-blur">
        <Sparkles className="size-4 shrink-0 text-accent" />
        <p className="min-h-6 flex-1 text-sm text-white/90">
          {text}
          <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-accent motion-safe:animate-pulse" />
        </p>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/70">
          Soon
        </span>
      </div>
      <div className="mt-3 flex items-center gap-1.5 pl-2">
        {[0, 1, 2].map((n) => (
          <span
            key={n}
            className="size-1.5 rounded-full bg-white/40 motion-safe:animate-bounce"
            style={{ animationDelay: `${n * 150}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────── section ─────────────────────────────── */

// Promotional only: the real Gemini-powered assistant is Phase 07.
export function AiPromo() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(70);
  const my = useMotionValue(30);
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${mx}% ${my}%, rgb(255 255 255 / 0.09), transparent 60%)`;
  const [hovered, setHovered] = useState(false);

  function onMove(e) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 100);
    my.set(((e.clientY - r.top) / r.height) * 100);
  }

  return (
    <section className="container-page mt-24" aria-labelledby="ai-heading">
      <Reveal>
        <div
          className="relative overflow-hidden rounded-3xl bg-brand-dark p-8 text-white sm:p-12"
          onPointerMove={onMove}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(50%_70%_at_85%_20%,rgb(37_99_235/0.5),transparent),radial-gradient(40%_60%_at_10%_100%,rgb(22_160_133/0.35),transparent)]"
          />
          {!reduce && (
            <motion.div
              aria-hidden="true"
              style={{ background: spotlight, opacity: hovered ? 1 : 0 }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            />
          )}
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <Badge className="bg-white/10 text-accent">
                <Bot className="motion-safe:animate-pulse" /> AI Shopping
                Assistant &middot; Coming soon
              </Badge>
              <h2
                id="ai-heading"
                className="mt-5 text-3xl font-extrabold sm:text-4xl"
              >
                Your personal phone expert, powered by AI
              </h2>
              <p className="mt-3 max-w-lg text-white/70">
                Get honest recommendations from our real inventory. Prices and
                stock always come from the store, never from the AI.
              </p>
              <TypingPreview reduce={reduce} />
            </div>
            <ul className="space-y-3">
              {FEATURES.map((f) => (
                <FeatureCard key={f.title} {...f} reduce={reduce} />
              ))}
            </ul>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
