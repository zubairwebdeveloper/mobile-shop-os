"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

// Section scroll karte waqt 3D mein seedha hota hai (perspective tilt + lift). Reduced motion / touch-light: seedha dikhta hai.
export function Scroll3D({ children, className, depth = 10 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 1", "start 0.65"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });
  const rotateX = useTransform(p, [0, 1], reduce ? [0, 0] : [depth, 0]);
  const y = useTransform(p, [0, 1], reduce ? [0, 0] : [40, 0]);
  const scale = useTransform(p, [0, 1], reduce ? [1, 1] : [0.97, 1]);
  const opacity = useTransform(p, [0, 1], reduce ? [1, 1] : [0.2, 1]);
  return (
    <div ref={ref} style={{ perspective: 1100 }} className={className}>
      <motion.div style={{ rotateX, y, scale, opacity, transformOrigin: "50% 100%" }}>{children}</motion.div>
    </div>
  );
}
