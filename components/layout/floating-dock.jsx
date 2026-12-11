"use client";

import { motion, useReducedMotion } from "framer-motion";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { StoreExtras } from "@/components/layout/store-extras";
import { AssistantWidget } from "@/components/ai/assistant-widget";

// Floating cluster (WhatsApp, store extras, AI assistant).
// Split out of StoreShell so the shell itself can stay an async server
// component — this is the only part of the shell that needs motion/state.
//
// Back-to-top sirf StoreExtras mein hai (ring + keyboard shortcuts ke saath).
// WhatsApp button ke apne hover/press effects hain, yahan dobara nahi lagaye.
//
// NOTE: wrappers around fixed-position children animate OPACITY ONLY. A transform
// (y/scale) on a parent turns it into the containing block for `position: fixed`
// descendants, which makes floating buttons jump while the animation runs.
export function FloatingDock({ aiConfigured }) {
  const prefersReducedMotion = useReducedMotion();

  // Right side: AI button ho to WhatsApp uske upar, warna neeche.
  const whatsappPosition = aiConfigured
    ? "right-4 bottom-36 md:bottom-20"
    : "right-4 bottom-20 md:bottom-4";

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.4, ease: "easeOut" }}
      >
        <WhatsAppButton className={whatsappPosition} />
      </motion.div>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.4, ease: "easeOut" }}
      >
        <StoreExtras />
      </motion.div>

      {aiConfigured && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.35, ease: "easeOut" }}
        >
          <AssistantWidget />
        </motion.div>
      )}
    </>
  );
}
