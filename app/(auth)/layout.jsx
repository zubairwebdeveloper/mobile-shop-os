import { StoreShell } from "@/components/layout/store-shell";

// Auth pages bhi public shell mein khulte hain; yahan koi redirect ya gate nahi hai.
export default function AuthLayout({ children }) {
  return <StoreShell>{children}</StoreShell>;
}
