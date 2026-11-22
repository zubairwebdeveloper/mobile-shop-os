import { Suspense } from "react";

// SaaS pages (landing, signup, platform panel) request-time data (host, cookies, session) use karte hain.
// Next 16 ko iske liye Suspense boundary chahiye, warna route "blocking" error deta hai.
export default function SaasLayout({ children }) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-sm text-muted-foreground">Loading...</div>}>
      {children}
    </Suspense>
  );
}
