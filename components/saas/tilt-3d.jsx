"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

// Mouse ke saath perspective tilt + chamak. Touch aur reduced-motion par seedha card.
export function Tilt3D({ children, className, max = 7 }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotateY = useSpring(useTransform(mx, [0, 1], reduce ? [0, 0] : [-max, max]), { stiffness: 220, damping: 22 });
  const rotateX = useSpring(useTransform(my, [0, 1], reduce ? [0, 0] : [max, -max]), { stiffness: 220, damping: 22 });
  const gx = useTransform(mx, [0, 1], ["0%", "100%"]);
  const gy = useTransform(my, [0, 1], ["0%", "100%"]);
  return (
    <div style={{ perspective: 900 }} className="h-full">
      <motion.div
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width);
          my.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          mx.set(0.5);
          my.set(0.5);
        }}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className={`group/tilt relative h-full transition-shadow duration-300 hover:shadow-xl ${className ?? ""}`}
      >
        {children}
        <motion.span
          aria-hidden="true"
          style={{ background: useMotionTemplateSafe(gx, gy) }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100"
        />
      </motion.div>
    </div>
  );
}

function useMotionTemplateSafe(x, y) {
  return useMotionTemplate`radial-gradient(circle at ${x} ${y}, rgb(255 255 255 / 0.12), transparent 55%)`;
}
