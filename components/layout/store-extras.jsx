"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { toast } from "sonner";
import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";

// "g" phir letter: g h = Home, g s = Shop, g c = Cart, g w = Wishlist, g t = Track order.
// "/" = search, "?" = shortcuts ki list.
const JUMPS = {
  h: "/",
  s: "/shop",
  c: "/cart",
  w: "/account/wishlist",
  t: "/track",
};
const SHOW_AFTER = 500;

function editable(el) {
  return (
    !!el &&
    (el.tagName === "INPUT" ||
      el.tagName === "TEXTAREA" ||
      el.tagName === "SELECT" ||
      el.isContentEditable)
  );
}

// Koi dialog/sheet khula ho to peeche ke page par shortcuts na chalen.
function modalOpen() {
  return !!document.querySelector('[role="dialog"][data-state="open"]');
}

// Back-to-top (scroll progress ring ke saath) + keyboard shortcuts.
export function StoreExtras() {
  const router = useRouter();
  const base = useBase();
  const reduce = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const spring = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 24,
    mass: 0.3,
  });
  const ring = reduce ? scrollYProgress : spring;
  const [show, setShow] = useState(false);
  const armed = useRef(false);
  const timer = useRef(null);

  useEffect(() => {
    setShow(scrollY.get() > SHOW_AFTER); // page reload par scroll restore ho to bhi sahi dikhe
    return scrollY.on("change", (v) => setShow(v > SHOW_AFTER));
  }, [scrollY]);

  useEffect(() => {
    function onKey(e) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        editable(e.target) ||
        modalOpen()
      )
        return;
      const k = e.key.toLowerCase();
      if (e.key === "/") {
        e.preventDefault();
        window.dispatchEvent(new Event("zm:search"));
        return;
      }
      if (e.key === "?") {
        toast("Keyboard shortcuts", {
          description:
            "/ search · g h home · g s shop · g c cart · g w wishlist · g t track order",
        });
        return;
      }
      if (armed.current) {
        armed.current = false;
        clearTimeout(timer.current);
        if (JUMPS[k]) {
          e.preventDefault();
          router.push(withBase(base, JUMPS[k]));
        }
        return;
      }
      if (k === "g") {
        armed.current = true;
        timer.current = setTimeout(() => {
          armed.current = false;
        }, 1500);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(timer.current);
    };
  }, [router, base]);

  return (
    <motion.button
      type="button"
      aria-label="Back to top"
      // Chhupa ho to na click ho, na Tab se focus mile.
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      initial={false}
      animate={{
        opacity: show ? 1 : 0,
        y: show ? 0 : 16,
        pointerEvents: show ? "auto" : "none",
      }}
      whileHover={reduce ? undefined : { y: -3 }}
      onClick={() =>
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
      }
      className="group/top fixed bottom-20 left-4 z-40 grid size-11 place-items-center rounded-full border bg-background/90 text-foreground shadow-lg backdrop-blur focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:bottom-4"
    >
      <svg
        viewBox="0 0 44 44"
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="22"
          cy="22"
          r="20"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.12"
          strokeWidth="2"
        />
        <motion.circle
          cx="22"
          cy="22"
          r="20"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ pathLength: ring }}
        />
      </svg>
      <ArrowUp
        className="size-4 transition-transform duration-200 group-hover/top:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover/top:translate-y-0"
        aria-hidden="true"
      />
    </motion.button>
  );
}
