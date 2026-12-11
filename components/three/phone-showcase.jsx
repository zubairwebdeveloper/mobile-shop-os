"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";

// three.js / R3F ko lazy-load karte hain: sirf wide screens par, aur WebGL support ho to.
// Mobile / WebGL-less / error ki surat mein CSS fallback dikhta hai.
// `loading` ab null nahi — ek skeleton dikhata hai taake heavy bundle load
// hote waqt khaali gap na lage.
const PhoneScene = dynamic(() => import("@/components/three/phone-scene"), {
  ssr: false,
  loading: () => <SceneSkeleton />,
});

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

const QUERY = "(min-width: 1024px)";
let webglOk;

function subscribe(callback) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSnapshot() {
  if (!window.matchMedia(QUERY).matches) return false;
  if (webglOk === undefined) webglOk = hasWebGL();
  return webglOk;
}

function SceneSkeleton() {
  return (
    <div className="absolute inset-0 grid place-items-center rounded-[2rem] border bg-card/40">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}

export function PhoneShowcase({ fallback }) {
  const reduce = useReducedMotion();
  const enabled = useSyncExternalStore(subscribe, getSnapshot, () => false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Auto-fade the hint after a while even if nobody touches it, so it
  // doesn't sit there forever once the point's been made.
  useEffect(() => {
    if (!enabled) return;
    const id = setTimeout(() => setHintDismissed(true), 6000);
    return () => clearTimeout(id);
  }, [enabled]);

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative mx-auto aspect-[4/5] w-full max-w-md"
    >
      {/* Ambient halo: a slow-rotating glow plus a softer breathing pulse,
          running continuously rather than only reacting to anything. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 rounded-full bg-[conic-gradient(from_0deg,color-mix(in_srgb,var(--primary)_35%,transparent),transparent_40%,color-mix(in_srgb,var(--primary)_20%,transparent)_70%,transparent)] blur-[90px] animate-[spin_18s_linear_infinite] motion-reduce:animate-none"
      />
      <div
        aria-hidden
        className="absolute inset-6 -z-10 rounded-full bg-primary/15 blur-[70px] animate-[pulse_7s_ease-in-out_infinite] motion-reduce:animate-none"
      />

      {!enabled ? (
        fallback
      ) : (
        <div
          className="absolute inset-0 cursor-grab transition-transform duration-500 ease-out hover:scale-[1.02] active:cursor-grabbing"
          onPointerDown={() => setHintDismissed(true)}
        >
          <PhoneScene spin={!reduce} />
        </div>
      )}

      <AnimatePresence>
        {enabled && !hintDismissed && (
          <motion.p
            key="drag-hint"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-none absolute inset-x-0 bottom-0 text-center text-xs text-muted-foreground"
          >
            {isTouch ? "Tap and drag to rotate" : "Drag to rotate"}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
