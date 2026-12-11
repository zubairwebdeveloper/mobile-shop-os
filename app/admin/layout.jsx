import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

// Admin area: store header/footer nahi (sidebar AdminShell deta hai), aur search engines ke liye band.
export const metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }) {
  return (
    <div className="admin-surface min-h-dvh bg-background text-foreground max-w-7xl mx-auto ">
      <a
        href="#main-content"
        className="fixed top-3 left-3 z-[100] -translate-y-20 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-lg transition-transform focus-visible:translate-y-0"
      >
        Skip to content
      </a>
      <Navbar />
      <main className="mt-6">{children}</main>
      <Footer />
    </div>
  );
}
