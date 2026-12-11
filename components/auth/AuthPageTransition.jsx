"use client";

import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

// Drop this into the (auth) route group's layout.jsx, wrapping {children}:
//
//   import { AuthPageTransition } from "@/components/auth/auth-page-transition";
//
//   export default function AuthLayout({ children }) {
//     return <AuthPageTransition>{children}</AuthPageTransition>;
//   }
//
// AuthCard itself has to stay a server component (no usePathname there),
// so the page-to-page cross-fade lives here instead, one level up. Each
// auth page (login, register, forgot-password, verify-email) still
// renders its own <AuthCard> as normal — this just animates the swap
// between them when the route changes.
export function AuthPageTransition({ children }) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) return children;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -12, scale: 0.98 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
