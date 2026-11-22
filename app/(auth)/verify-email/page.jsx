import { Suspense } from "react";
import { VerifyEmailPanel } from "@/components/auth/verify-email-panel";

export const metadata = { title: "Verify email", description: "Verify your email address.", robots: { index: false } };

// useSearchParams() Suspense ke andar rehna chahiye.
export default function Page() {
  return (
    <Suspense fallback={<div className="container-page py-16" aria-busy="true" />}>
      <VerifyEmailPanel />
    </Suspense>
  );
}
