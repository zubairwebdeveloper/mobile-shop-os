"use client";

import { useState, useEffect } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useMotionValueEvent,
} from "framer-motion";

export function ScrollProgress() {
  const reduceMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.25,
    restDelta: 0.001,
  });

  const [progress, setProgress] = useState(0);
  const [scrollDirection, setScrollDirection] = useState("down");
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, "change", (current) => {
    const previous = scrollY.getPrevious() ?? 0;

    if (current > 20) {
      setVisible(true);
    } else {
      setVisible(false);
    }

    if (current > previous) {
      setScrollDirection("down");
    } else if (current < previous) {
      setScrollDirection("up");
    }
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    setProgress(Math.round(latest * 100));
  });

  if (reduceMotion) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-[100] h-[2px] bg-primary/15"
      >
        <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
      </div>
    );
  }

  return (
    <>
      {/* Main Progress Track */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] bg-transparent"
      >
        {/* Track */}
        <div className="absolute inset-0 bg-primary/10" />

        {/* Animated Progress */}
        <motion.div
          className="relative h-full origin-left bg-primary"
          style={{
            scaleX: smoothProgress,
          }}
        >
          {/* Soft glow */}
          <div className="absolute inset-0 shadow-[0_0_8px_2px_var(--primary)] opacity-40" />

          {/* Bright leading edge */}
          <div className="absolute right-0 top-1/2 h-2 w-[3px] -translate-y-1/2 rounded-full bg-primary shadow-[0_0_10px_3px_var(--primary)]" />
        </motion.div>
      </div>

      {/* Floating Reading Indicator */}
      <motion.div
        initial={{ opacity: 0, y: -12, scale: 0.9 }}
        animate={{
          opacity: visible ? 1 : 0,
          y: visible ? 0 : -12,
          scale: visible ? 1 : 0.9,
        }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="pointer-events-none fixed right-4 top-4 z-[99] hidden sm:block"
      >
        <div className="flex items-center gap-2 rounded-full border border-border/60 bg-background/85 px-3 py-1.5 shadow-lg backdrop-blur-xl">
          {/* Direction indicator */}
          <motion.div
            animate={{
              rotate: scrollDirection === "down" ? 0 : 180,
            }}
            transition={{ duration: 0.2 }}
            className="flex size-4 items-center justify-center text-primary"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="size-3.5"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14" />
              <path d="m19 12-7 7-7-7" />
            </svg>
          </motion.div>

          {/* Progress Percentage */}
          <span className="min-w-[30px] text-xs font-semibold tabular-nums">
            {progress}%
          </span>

          {/* Separator */}
          <span className="h-3 w-px bg-border" />

          {/* Status */}
          <span className="text-[9px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {progress >= 100 ? "Finished" : "Reading"}
          </span>
        </div>
      </motion.div>
    </>
  );
}
