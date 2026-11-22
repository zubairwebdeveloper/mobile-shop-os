import { Suspense } from "react";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata = { title: "Reset password", description: "Reset your ZUBAIR MOBILE password.", robots: { index: false } };

// useSearchParams() Suspense ke andar rehna chahiye.
export default function Page() {
  return (
    <Suspense fallback={<div className="container-page py-16" aria-busy="true" />}>
      <ForgotForm />
    </Suspense>
  );
}
