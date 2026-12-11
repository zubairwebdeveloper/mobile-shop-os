"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/auth-provider";
import { useHydrated } from "@/hooks/use-hydrated";

// Sirf us page ke andar gate lagata hai jo account data dikhata hai. Public pages is se nahi guzarte.
export function AuthGate({ children }) {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const { user, loading, configured } = useAuth();

  if (!hydrated || (configured && loading)) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Loading your account...</span>
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!configured || !user) {
    // pathname null ho to "next=null" nahi, account ke home par wapas bhejo.
    const next = encodeURIComponent(pathname || "/account");
    return (
      <div className="grid place-items-center rounded-3xl border border-dashed px-6 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Lock className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-xl font-extrabold">Sign in to continue</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {configured
            ? "Your profile and orders are private to your account."
            : "Accounts are not available yet because Firebase is not configured."}
        </p>
        {configured && (
          <Link
            href={`/login?next=${next}`}
            className={cn(buttonVariants({ size: "lg" }), "mt-6")}
          >
            Sign in
          </Link>
        )}
      </div>
    );
  }

  return children;
}
