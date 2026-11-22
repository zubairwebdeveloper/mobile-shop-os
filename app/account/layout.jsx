import { StoreShell } from "@/components/layout/store-shell";

// Account area shell. Login zaroori hone ka check page level par AuthGate se hota hai
// (wishlist public rehti hai); yahan koi middleware / redirect nahi.
export default function AccountLayout({ children }) {
  return <StoreShell>{children}</StoreShell>;
}
