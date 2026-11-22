import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Sign in", description: "Sign in to your ZUBAIR MOBILE account.", robots: { index: false } };

// useSearchParams() Suspense ke andar rehna chahiye.
export default function Page() {
  return (
    <Suspense fallback={<div className="container-page py-16" aria-busy="true" />}>
      <LoginForm />
    </Suspense>
  );
}
