"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Boxes, LayoutDashboard, LogOut, Package, ShieldCheck, ShoppingBag, Smartphone, Store, Truck, Wrench, ClipboardList, Sparkles, LifeBuoy, Repeat, Star, Users, ScrollText, Tag, HelpCircle, Newspaper, Settings, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";
import { ROUTE_PERMISSIONS, ROLE_LABELS } from "@/lib/auth/rbac";
import { logoutAction } from "@/app/admin/login/actions";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes, badge: "lowStock" },
  { href: "/admin/purchases", label: "Purchases", icon: ClipboardList },
  { href: "/admin/suppliers", label: "Suppliers", icon: Truck },
  { href: "/admin/devices", label: "Devices (IMEI)", icon: Smartphone },
  { href: "/admin/warranties", label: "Warranties", icon: ShieldCheck },
  { href: "/admin/repairs", label: "Repairs", icon: Wrench },
  { href: "/admin/tickets", label: "Support tickets", icon: LifeBuoy },
  { href: "/admin/trade-ins", label: "Trade-ins", icon: Repeat },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/categories", label: "Categories", icon: Layers },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/faqs", label: "FAQs", icon: HelpCircle },
  { href: "/admin/blog", label: "Blog", icon: Newspaper },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/ai", label: "AI assistant", icon: Sparkles },
  { href: "/admin/staff", label: "Staff", icon: Users },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ children, lowStockCount = 0, permissions = [], user }) {
  const site = useSite();
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await logoutAction();
    router.replace("/admin/login");
  }

  return (
    <div className="min-h-dvh bg-muted/30">
      <div className="flex min-h-dvh flex-col md:flex-row">
        <aside className="border-b bg-background md:w-56 md:border-r md:border-b-0">
          <div className="flex items-center justify-between gap-2 p-4 md:block">
            <p className="font-heading text-sm font-extrabold tracking-wide uppercase">{site.shortName || site.name}</p>
            <p className="hidden text-xs text-muted-foreground md:block">{user ? `${ROLE_LABELS[user.role] ?? user.role}` : "Admin panel"}</p>
            {user && <p className="hidden max-w-44 truncate text-xs text-muted-foreground md:block" title={user.email}>{user.email}</p>}
            <Button type="button" variant="ghost" size="sm" onClick={logout} className="md:hidden">
              <LogOut className="size-4" /> Sign out
            </Button>
          </div>
          <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
            {LINKS.filter((l) => permissions.includes(ROUTE_PERMISSIONS[l.href])).map(({ href, label, icon: Icon, badge }) => {
              const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
                    active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" /> {label}
                  {badge === "lowStock" && lowStockCount > 0 && (
                    <span className="ml-auto rounded-full bg-destructive px-1.5 text-[10px] leading-4 font-bold text-white" aria-label={`${lowStockCount} low stock items`}>
                      {lowStockCount}
                    </span>
                  )}
                </Link>
              );
            })}
            <Link href={withBase(site.base, "/")} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap text-muted-foreground hover:bg-muted hover:text-foreground">
              <Store className="size-4" /> View store
            </Link>
          </nav>
          <div className="mt-6 hidden p-3 md:block">
            <Button type="button" variant="outline" size="sm" onClick={logout} className="w-full">
              <LogOut className="size-4" /> Sign out
            </Button>
          </div>
        </aside>
        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
