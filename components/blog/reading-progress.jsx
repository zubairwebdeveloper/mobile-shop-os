"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

// Page ke upar patli bar jo scroll ke saath bharti hai. Reduced motion mein dikhai nahi deti.
export function ReadingProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  if (reduce) return null;
  return <motion.div aria-hidden="true" style={{ scaleX, transformOrigin: "0% 50%" }} className="fixed inset-x-0 top-0 z-50 h-0.5 bg-primary" />;
}
