"use client";

import { useBase } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { reload } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { AuthCard, NotConfiguredNotice } from "@/components/auth/auth-card";
import { useAuth } from "@/features/auth/auth-provider";
import { resendVerification } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { cn } from "@/lib/utils";
import { safeRedirect } from "@/lib/utils/redirect";

export function VerifyEmailPanel() {
  const base = useBase();
  const router = useRouter();
  const next = safeRedirect(useSearchParams().get("next"));
  const { user, loading, configured } = useAuth();
  const [busy, setBusy] = useState(false);

  async function resend() {
    setBusy(true);
    try {
      await resendVerification();
      toast.success("Verification email sent.");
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
    <AuthCard title="Verify your email" description="Email verification keeps your account and orders safe.">
      {!configured ? (
        <NotConfiguredNotice />
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !user ? (
        <Link href={withBase(base, "/login")} className={cn(buttonVariants(), "w-full")}>
          Sign in to continue
        </Link>
      ) : (
        <div className="space-y-4">
          <p className="text-sm">
            We sent a link to <strong>{user.email}</strong>. Open it, then come back here.
          </p>
          <Button className="w-full" onClick={check} disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}I have verified my email
          </Button>
          <Button variant="outline" className="w-full" onClick={resend} disabled={busy}>
            Resend email
          </Button>
          <Link href={next} className="block text-center text-sm text-muted-foreground hover:text-foreground">
            Skip for now
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
