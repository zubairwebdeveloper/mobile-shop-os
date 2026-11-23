// Admin area: store header/footer nahi, aur search engines ke liye band.
export const metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }) {
  return <div className="admin-surface min-h-dvh bg-background text-foreground">{children}</div>;
}
