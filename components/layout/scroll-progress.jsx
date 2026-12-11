"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

// Page ke upar patli scroll progress line (reduced motion mein nahi).
export function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  if (reduce) return null;
  return <motion.div aria-hidden="true" style={{ scaleX }} className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left scroll-snake" />;
}
