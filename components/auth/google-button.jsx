"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { loginWithGoogle } from "@/features/auth/auth-service";
import { authErrorMessage } from "@/features/auth/auth-errors";

export function GoogleButton({ onSuccess, disabled }) {
  const [busy, setBusy] = useState(false);

  async function click() {
    setBusy(true);
    try {
      await loginWithGoogle();
      onSuccess?.();
    } catch (e) {
      const msg = authErrorMessage(e);
      if (!/cancelled/i.test(msg)) toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type="button" variant="outline" className="w-full" onClick={click} disabled={disabled || busy}>
      {busy && <Loader2 className="size-4 animate-spin" />}
      Continue with Google
    </Button>
  );
}

export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground uppercase" aria-hidden="true">
      <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
    </div>
  );
}
