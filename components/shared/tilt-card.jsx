"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { useRef } from "react";

// Props pehle jaise: children, className, max (tilt ki hadd, degrees).
// Naye optional props:
//   scale    - hover par kitna bara hota hai (default 1.02, 1 = na bare)
//   glare    - roshni ka chamak (default true)
//   disabled - true par tilt band (jaise form mein type karte waqt)
export function TiltCard({
  children,
  className = "",
  max = 7,
  scale = 1.02,
  glare = true,
  disabled = false,
}) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const sx = useSpring(x, { stiffness: 220, damping: 22, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 220, damping: 22, mass: 0.5 });
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const glareBg = useTransform(
    [sx, sy],
    ([gx, gy]) =>
      `radial-gradient(260px circle at ${gx * 100}% ${gy * 100}%, rgba(255,255,255,0.22), transparent 62%)`,
  );

  function onMove(e) {
    if (disabled || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width);
    y.set((e.clientY - r.top) / r.height);
  }
  function onLeave() {
    x.set(0.5);
    y.set(0.5);
  }

  if (reduce || disabled) return <div className={className}>{children}</div>;

  return (
    <div style={{ perspective: 1000 }} className="h-full">
      <motion.div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        whileHover={scale === 1 ? undefined : { scale }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className={
          "group/tilt relative h-full will-change-transform " + className
        }
      >
        {children}
        {glare && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100"
          />
        )}
      </motion.div>
    </div>
  );
}

// Andar ke kisi hisse ko "uthane" ke liye (parallax depth): <TiltLayer z={24}>…</TiltLayer>
// TiltCard ke bahar ya reduced motion mein ye bina asar ke chalta hai.
export function TiltLayer({ z = 20, className = "", children }) {
  const reduce = useReducedMotion();
  return (
    <div
      className={className}
      style={reduce ? undefined : { transform: `translateZ(${z}px)` }}
    >
      {children}
    </div>
  );
}
