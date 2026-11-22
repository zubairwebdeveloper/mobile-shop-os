import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = { title: "Create account", description: "Create a ZUBAIR MOBILE account.", robots: { index: false } };

// useSearchParams() Suspense ke andar rehna chahiye.
export default function Page() {
  return (
    <Suspense fallback={<div className="container-page py-16" aria-busy="true" />}>
      <RegisterForm />
    </Suspense>
  );
}
