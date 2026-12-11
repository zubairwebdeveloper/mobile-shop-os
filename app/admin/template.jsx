"use client";

import { motion, useReducedMotion } from "framer-motion";

// Har admin page badalne par halka 3D entrance (perspective tilt + fade). Reduced motion mein sirf fade.
export default function AdminTemplate({ children }) {
  const reduce = useReducedMotion();
  return (
    <div style={{ perspective: 1200 }}>
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, rotateX: 3 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: "50% 0%" }}
      >
        {children}
      </motion.div>
    </div>
  );
}
