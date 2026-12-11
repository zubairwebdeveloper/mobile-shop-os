"use client";

import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { reload } from "firebase/auth";
import { Loader2, CheckCircle2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
  AnimatePresence,
} from "framer-motion";
import { Button, buttonVariants } from "@/components/ui/button";
import { AuthCard, NotConfiguredNotice } from "@/components/auth/auth-card";
import { useAuth } from "@/features/auth/auth-provider";
import { resendVerification } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { cn } from "@/lib/utils";
import { safeRedirect } from "@/lib/utils/redirect";

const RESEND_COOLDOWN_SECONDS = 60;

// --- 3D tilt wrapper --------------------------------------------------
// NOTE: identical to the one used in RegisterForm. Worth extracting to
// components/shared/tilt-card.jsx and importing in both places instead
// of duplicating — happy to do that split if you want.
function TiltCard({ children }) {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [4, -4]), {
    stiffness: 220,
    damping: 20,
  });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-4, 4]), {
    stiffness: 220,
    damping: 20,
  });
  const glowX = useTransform(x, [-0.5, 0.5], ["0%", "100%"]);
  const glowY = useTransform(y, [-0.5, 0.5], ["0%", "100%"]);

  function handleMouseMove(e) {
    if (prefersReducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        prefersReducedMotion
          ? undefined
          : { rotateX, rotateY, transformPerspective: 1000 }
      }
      className="group relative [transform-style:preserve-3d]"
    >
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: useTransform(
              [glowX, glowY],
              ([gx, gy]) =>
                `radial-gradient(420px circle at ${gx} ${gy}, color-mix(in srgb, var(--primary) 14%, transparent), transparent 60%)`,
            ),
          }}
        />
      )}
      {children}
    </motion.div>
  );
}

function HoverButton({ children, ...props }) {
  return (
    <motion.div
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
    >
      <Button {...props}>{children}</Button>
    </motion.div>
  );
}

export function VerifyEmailPanel() {
  const base = useBase();
  const router = useRouter();
  const next = safeRedirect(useSearchParams().get("next"));
  const { user, loading, configured } = useAuth();
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  async function resend() {
    setBusy(true);
    try {
      await resendVerification();
      toast.success("Verification email sent.");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (e) {
      toast.error(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    setBusy(true);
    try {
      await reload(user);
      if (user.emailVerified) router.replace(next);
      else toast("Not verified yet. Open the link in your email first.");
    } catch (e) {
      toast.error(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <TiltCard>
      <AuthCard
        title="Verify your email"
        description="Email verification keeps your account and orders safe."
      >
        {!configured ? (
          <NotConfiguredNotice />
        ) : loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !user ? (
          <Link
            href={withBase(base, "/login")}
            className={cn(buttonVariants(), "w-full")}
          >
            Sign in to continue
          </Link>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2.5 text-sm">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
              <MailCheck className="size-4 shrink-0 text-muted-foreground" />
              <span>
                We sent a link to{" "}
                <strong className="font-medium text-foreground">
                  {user.email}
                </strong>
              </span>
            </div>

            <HoverButton
              className="w-full overflow-hidden"
              onClick={check}
              disabled={busy}
            >
              <AnimatePresence mode="wait" initial={false}>
                {busy ? (
                  <motion.span
                    key="checking"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="inline-flex items-center gap-2"
                  >
                    <Loader2 className="size-4 animate-spin" />
                    Checking
                  </motion.span>
                ) : (
                  <motion.span
                    key="idle"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="inline-flex items-center gap-2"
                  >
                    <CheckCircle2 className="size-4" />I have verified my email
                  </motion.span>
                )}
              </AnimatePresence>
            </HoverButton>

            <HoverButton
              variant="outline"
              className="w-full"
              onClick={resend}
              disabled={busy || cooldown > 0}
            >
              {cooldown > 0 ? `Resend email (${cooldown}s)` : "Resend email"}
            </HoverButton>

            <Link
              href={next}
              className="block text-center text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              Skip for now
            </Link>
          </div>
        )}
      </AuthCard>
    </TiltCard>
  );
}
