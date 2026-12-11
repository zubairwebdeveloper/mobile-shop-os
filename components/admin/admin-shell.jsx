"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  BarChart3,
  Boxes,
  ChevronRight,
  ClipboardList,
  HelpCircle,
  History,
  Keyboard,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Newspaper,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Repeat,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Tag,
  Tags,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";
import { ROUTE_PERMISSIONS, ROLE_LABELS } from "@/lib/auth/rbac";
import { logoutAction } from "@/app/admin/login/actions";

// `key` = shortcut: pehle "g" dabao, phir yeh letter (jaise g p = Products). Sab unique hain.
const GROUPS = [
  {
    title: "Sales",
    links: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, key: "d" },
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag, key: "o" },
      { href: "/admin/products", label: "Products", icon: Package, key: "p" },
      { href: "/admin/reviews", label: "Reviews", icon: Star, key: "e" },
      { href: "/admin/coupons", label: "Coupons", icon: Tag, key: "k" },
    ],
  },
  {
    title: "Stock",
    links: [
      {
        href: "/admin/inventory",
        label: "Inventory",
        icon: Boxes,
        key: "i",
        badge: "lowStock",
      },
      {
        href: "/admin/purchases",
        label: "Purchases",
        icon: ClipboardList,
        key: "u",
      },
      { href: "/admin/suppliers", label: "Suppliers", icon: Truck, key: "s" },
      {
        href: "/admin/devices",
        label: "Devices (IMEI)",
        icon: Smartphone,
        key: "v",
      },
    ],
  },
  {
    title: "After sales",
    links: [
      {
        href: "/admin/warranties",
        label: "Warranties",
        icon: ShieldCheck,
        key: "w",
      },
      { href: "/admin/repairs", label: "Repairs", icon: Wrench, key: "r" },
      {
        href: "/admin/tickets",
        label: "Support tickets",
        icon: LifeBuoy,
        key: "t",
      },
      { href: "/admin/trade-ins", label: "Trade-ins", icon: Repeat, key: "n" },
    ],
  },
  {
    title: "Content",
    links: [
      {
        href: "/admin/categories",
        label: "Categories",
        icon: Layers,
        key: "c",
      },
      { href: "/admin/brands", label: "Brands", icon: Tags, key: "b" },
      { href: "/admin/faqs", label: "FAQs", icon: HelpCircle, key: "q" },
      { href: "/admin/blog", label: "Blog", icon: Newspaper, key: "j" },
    ],
  },
  {
    title: "Business",
    links: [
      { href: "/admin/reports", label: "Reports", icon: BarChart3, key: "m" },
      { href: "/admin/ai", label: "AI assistant", icon: Sparkles, key: "l" },
      { href: "/admin/staff", label: "Staff", icon: Users, key: "h" },
      { href: "/admin/audit", label: "Audit log", icon: ScrollText, key: "y" },
      { href: "/admin/settings", label: "Settings", icon: Settings, key: "z" },
    ],
  },
];

const RECENT_KEY = "admin-recent-pages";
const COLLAPSE_KEY = "admin-sidebar-collapsed";

function isEditable(el) {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

function Kbd({ children, className }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border bg-muted px-1 font-sans text-[10px] font-bold text-muted-foreground",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

/* Button wrapper: hover lift + shine sweep, press squeeze. Plain wrapper (no asChild). */
function ShineButton({ children, reduce, className, ...props }) {
  return (
    <motion.span
      className="inline-flex w-full"
      whileHover={reduce ? undefined : { y: -2, scale: 1.02 }}
      whileTap={reduce ? undefined : { scale: 0.96, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
    >
      <Button
        {...props}
        className={cn(
          "group/btn relative w-full overflow-hidden shadow-sm transition-shadow hover:shadow-lg hover:shadow-primary/25",
          className,
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-[400%]"
        />
        <span className="relative z-10 inline-flex items-center gap-1.5">
          {children}
        </span>
      </Button>
    </motion.span>
  );
}

export function AdminShell({
  children,
  lowStockCount = 0,
  permissions = [],
  user,
}) {
  const site = useSite();
  const pathname = usePathname();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [armed, setArmed] = useState(false); // "g" dabaya gaya
  const [recent, setRecent] = useState([]);
  const [collapsed, setCollapsed] = useState(false); // desktop sidebar: icons only
  const armTimer = useRef(null);

  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({
        ...g,
        links: g.links.filter((l) =>
          permissions.includes(ROUTE_PERMISSIONS[l.href]),
        ),
      })).filter((g) => g.links.length),
    [permissions],
  );
  const flat = useMemo(
    () => groups.flatMap((g) => g.links.map((l) => ({ ...l, group: g.title }))),
    [groups],
  );
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? flat.filter(
          (l) =>
            l.label.toLowerCase().includes(q) ||
            l.group.toLowerCase().includes(q),
        )
      : flat;
  }, [flat, query]);

  const isActive = (href) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  const current = flat.find((l) => isActive(l.href));

  // Recent pages (last 5) kept in localStorage, shown in the quick-jump palette.
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"));
    } catch {
      /* storage unavailable */
    }
  }, []);
  const currentHref = current?.href;
  useEffect(() => {
    if (!currentHref) return;
    try {
      const prev = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      const next = [
        currentHref,
        ...prev.filter((h) => h !== currentHref),
      ].slice(0, 5);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      setRecent(next);
    } catch {
      /* storage unavailable */
    }
  }, [currentHref]);

  const recentLinks = recent
    .map((h) => flat.find((l) => l.href === h))
    .filter((l) => l && l.href !== currentHref)
    .slice(0, 4);

  async function logout() {
    await logoutAction();
    router.replace("/admin/login");
  }

  function go(href) {
    setPaletteOpen(false);
    setQuery("");
    router.push(href);
  }

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }

  // Keyboard shortcuts: Ctrl/Cmd+B = sidebar toggle, Ctrl/Cmd+K ya "/" = search, "?" = help, "g" phir letter = jump. Form fields mein band.
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "b" &&
        !e.target?.isContentEditable
      ) {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || isEditable(e.target)) return;
      if (e.key === "/") {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }
      const k = e.key.toLowerCase();
      if (armed) {
        clearTimeout(armTimer.current);
        setArmed(false);
        const hit = flat.find((l) => l.key === k);
        if (hit) {
          e.preventDefault();
          router.push(hit.href);
        }
        return;
      }
      if (k === "g") {
        setArmed(true);
        armTimer.current = setTimeout(() => setArmed(false), 1500);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(armTimer.current);
    };
  }, [armed, flat, router, collapsed]);

  // Keep the highlighted palette row visible while using arrow keys.
  useEffect(() => {
    if (!paletteOpen) return;
    document
      .getElementById(`pal-opt-${cursor}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor, paletteOpen]);

  // Scroll: progress bar + 3D top bar (perspective tilt) + back-to-top.
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 24,
    mass: 0.3,
  });
  const tilt = useTransform(scrollY, [0, 160], reduce ? [0, 0] : [0, -7]);
  const lift = useTransform(scrollY, [0, 160], reduce ? [0, 0] : [0, 12]);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    return scrollY.on("change", (v) => setScrolled(v > 280));
  }, [scrollY]);

  return (
    <div className="min-h-dvh bg-muted/30 max-w-7xl mx-auto">
      <motion.div
        aria-hidden="true"
        style={{ scaleX: reduce ? scrollYProgress : progress }}
        className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-primary"
      />

      <div className="flex min-h-dvh flex-col md:flex-row">
        <aside
          className={cn(
            "border-b bg-background transition-[width] duration-300 ease-out md:sticky md:top-0 md:h-dvh md:shrink-0 md:overflow-x-hidden md:overflow-y-auto md:border-r md:border-b-0",
            collapsed ? "md:w-16" : "md:w-60",
          )}
        >
          <div
            className={cn(
              "flex items-center justify-between gap-2 p-4 md:block",
              collapsed && "md:px-2",
            )}
          >
            <div
              className={cn(
                "flex items-center gap-2",
                collapsed && "md:justify-center",
              )}
            >
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm"
              >
                <Store className="size-4" />
              </span>
              <div className={cn("min-w-0", collapsed && "md:hidden")}>
                <p className="truncate font-heading text-sm font-extrabold tracking-wide uppercase">
                  {site.shortName || site.name}
                </p>
                <p className="hidden text-xs text-muted-foreground md:block">
                  {user
                    ? `${ROLE_LABELS[user.role] ?? user.role}`
                    : "Admin panel"}
                </p>
              </div>
            </div>
            {user && (
              <p
                className={cn(
                  "mt-1 hidden max-w-48 truncate text-xs text-muted-foreground",
                  collapsed ? "md:hidden" : "md:block",
                )}
                title={user.email}
              >
                {user.email}
              </p>
            )}
            <motion.button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              title="Toggle sidebar (Ctrl+B)"
              whileHover={reduce ? undefined : { y: -2, scale: 1.03 }}
              whileTap={reduce ? undefined : { scale: 0.94 }}
              className={cn(
                "mt-3 hidden w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex",
                collapsed && "md:justify-center md:px-0",
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
              <span
                className={cn("flex-1 text-left", collapsed && "md:hidden")}
              >
                Collapse
              </span>
              <Kbd className={collapsed ? "md:hidden" : undefined}>Ctrl B</Kbd>
            </motion.button>
            <div className="flex items-center gap-1 md:hidden">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Quick jump"
                onClick={() => setPaletteOpen(true)}
              >
                <Search />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={logout}>
                <LogOut className="size-4" /> Sign out
              </Button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Quick jump"
            title="Quick jump (/)"
            className={cn(
              "mx-3 mb-3 hidden w-[calc(100%-1.5rem)] items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-left text-sm text-muted-foreground transition-all hover:-translate-y-0.5 hover:bg-muted hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex",
              collapsed &&
                "md:mx-2 md:w-[calc(100%-1rem)] md:justify-center md:px-0",
            )}
          >
            <Search className="size-4" />
            <span className={cn("flex-1", collapsed && "md:hidden")}>
              Quick jump
            </span>
            <Kbd className={collapsed ? "md:hidden" : undefined}>/</Kbd>
          </button>

          <nav
            aria-label="Admin"
            className={cn(
              "flex gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] md:flex-col md:gap-0 md:pb-0 md:[perspective:700px]",
              collapsed && "md:px-2",
            )}
          >
            {groups.map((group) => (
              <div key={group.title} className="flex gap-1 md:block md:py-2">
                {group.title !== groups[0].title && (
                  <div
                    aria-hidden="true"
                    className={cn(
                      "mx-2 my-1 hidden border-t",
                      collapsed && "md:block",
                    )}
                  />
                )}
                <p
                  className={cn(
                    "hidden px-3 pb-1 text-[11px] font-bold tracking-wide text-muted-foreground/80",
                    collapsed ? "md:hidden" : "md:block",
                  )}
                >
                  {group.title}
                </p>
                {group.links.map(({ href, label, icon: Icon, badge }) => {
                  const active = isActive(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      title={collapsed ? label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group/nav relative isolate flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-[color,background-color,transform,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        collapsed && "md:justify-center md:px-0",
                        active
                          ? "text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground hover:shadow-sm motion-safe:md:hover:[transform:rotateY(-7deg)_translateX(3px)_translateZ(6px)]",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId={reduce ? undefined : "admin-nav-active"}
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 34,
                          }}
                          className="absolute inset-0 -z-10 rounded-lg bg-primary shadow-sm"
                        />
                      )}
                      <Icon className="size-4 transition-transform duration-200 group-hover/nav:scale-125 motion-safe:group-hover/nav:-rotate-6" />
                      <span
                        className={cn("relative", collapsed && "md:sr-only")}
                      >
                        {label}
                        {!active && (
                          <span
                            aria-hidden="true"
                            className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/nav:scale-x-100"
                          />
                        )}
                      </span>
                      {badge === "lowStock" && lowStockCount > 0 ? (
                        <span
                          className={cn(
                            "ml-auto rounded-full bg-destructive px-1.5 text-[10px] leading-4 font-bold text-white",
                            collapsed &&
                              "md:absolute md:top-1 md:right-1.5 md:ml-0 md:size-2 md:overflow-hidden md:p-0 md:text-[0px]",
                          )}
                          aria-label={`${lowStockCount} low stock items`}
                        >
                          {lowStockCount}
                        </span>
                      ) : (
                        <ArrowRight
                          aria-hidden="true"
                          className={cn(
                            "ml-auto hidden size-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover/nav:translate-x-0 group-hover/nav:opacity-100 md:block",
                            active && "hidden",
                            collapsed && "md:hidden",
                          )}
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
            <Link
              href={withBase(site.base, "/")}
              title={collapsed ? "View store" : undefined}
              className={cn(
                "group/nav flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:mt-2",
                collapsed && "md:justify-center md:px-0",
              )}
            >
              <Store className="size-4 transition-transform duration-200 group-hover/nav:scale-125" />
              <span className={cn("relative", collapsed && "md:sr-only")}>
                View store
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/nav:scale-x-100"
                />
              </span>
              <ArrowRight
                aria-hidden="true"
                className={cn(
                  "ml-auto hidden size-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover/nav:translate-x-0 group-hover/nav:opacity-100 md:block",
                  collapsed && "md:hidden",
                )}
              />
            </Link>
          </nav>

          <div
            className={cn(
              "mt-4 hidden space-y-3 p-3 md:block",
              collapsed && "md:px-2",
            )}
          >
            <ShineButton
              type="button"
              variant="outline"
              size="sm"
              reduce={reduce}
              aria-label="Sign out"
              title="Sign out"
              onClick={logout}
            >
              <LogOut className="size-4" />
              <span className={cn(collapsed && "md:hidden")}>Sign out</span>
            </ShineButton>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="Keyboard shortcuts"
              className="mx-auto flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <Keyboard className="size-3.5" />
              <span className={cn(collapsed && "md:hidden")}>
                <Kbd>g</Kbd> then a letter · <Kbd>Ctrl</Kbd> <Kbd>K</Kbd> ·{" "}
                <Kbd>?</Kbd>
              </span>
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1" style={{ perspective: 900 }}>
          {current && (
            <motion.div
              style={{ rotateX: tilt, y: lift, transformOrigin: "50% 0%" }}
              className={cn(
                "sticky top-0 z-30 hidden items-center justify-between gap-3 border-b px-6 py-3 backdrop-blur transition-shadow md:flex lg:px-8",
                "bg-background/80",
                scrolled && "shadow-md",
              )}
            >
              <div className="flex items-center gap-3">
                <motion.button
                  type="button"
                  onClick={toggleSidebar}
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  aria-expanded={!collapsed}
                  title="Toggle sidebar (Ctrl+B)"
                  whileHover={reduce ? undefined : { y: -2, scale: 1.08 }}
                  whileTap={reduce ? undefined : { scale: 0.9 }}
                  className="grid size-8 place-items-center rounded-lg border text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {collapsed ? (
                    <PanelLeftOpen className="size-4" />
                  ) : (
                    <PanelLeftClose className="size-4" />
                  )}
                </motion.button>
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-1.5 text-sm"
                >
                  <span className="text-muted-foreground">Admin</span>
                  {current.href !== "/admin" && (
                    <>
                      <ChevronRight className="size-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {current.group}
                      </span>
                    </>
                  )}
                  <ChevronRight className="size-3.5 text-muted-foreground" />
                  <current.icon className="size-4 text-primary" />
                  <span className="font-bold">{current.label}</span>
                </nav>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "text-xs text-muted-foreground transition-opacity",
                    armed ? "opacity-100" : "opacity-0",
                  )}
                  role="status"
                >
                  Press a letter to jump…
                </span>
                <Kbd className="hidden lg:inline-flex">g {current.key}</Kbd>
              </div>
            </motion.div>
          )}
          <main id="main-content" className="min-w-0 p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>

      <motion.button
        type="button"
        aria-label="Back to top"
        tabIndex={scrolled ? 0 : -1}
        aria-hidden={!scrolled}
        initial={false}
        animate={{
          opacity: scrolled ? 1 : 0,
          y: scrolled ? 0 : 16,
          pointerEvents: scrolled ? "auto" : "none",
        }}
        whileHover={reduce ? undefined : { y: -3, scale: 1.08 }}
        whileTap={reduce ? undefined : { scale: 0.92 }}
        onClick={() =>
          window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
        }
        className="fixed right-4 bottom-4 z-40 grid size-10 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl hover:shadow-primary/30"
      >
        <ArrowUp className="size-4" />
      </motion.button>

      {/* Quick jump palette */}
      <Dialog
        open={paletteOpen}
        onOpenChange={(o) => {
          setPaletteOpen(o);
          if (!o) setQuery("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quick jump</DialogTitle>
            <DialogDescription>
              Type to search, use ↑ ↓ and Enter.
            </DialogDescription>
          </DialogHeader>
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              } else if (e.key === "Enter" && results[cursor]) {
                e.preventDefault();
                go(results[cursor].href);
              }
            }}
            placeholder="Orders, Reports, Settings…"
            aria-label="Search admin pages"
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          {!query && recentLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <History
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              {recentLinks.map((l) => (
                <motion.button
                  key={l.href}
                  type="button"
                  onClick={() => go(l.href)}
                  whileHover={reduce ? undefined : { y: -2, scale: 1.05 }}
                  whileTap={reduce ? undefined : { scale: 0.94 }}
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors hover:border-primary hover:bg-primary/10"
                >
                  <l.icon className="size-3" />
                  {l.label}
                </motion.button>
              ))}
            </div>
          )}

          <ul
            className="max-h-72 space-y-0.5 overflow-y-auto"
            role="listbox"
            aria-label="Pages"
          >
            {results.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                No page matches “{query}”.
              </li>
            )}
            {results.map((l, i) => (
              <li
                key={l.href}
                id={`pal-opt-${i}`}
                role="option"
                aria-selected={i === cursor}
              >
                {(i === 0 || results[i - 1].group !== l.group) && (
                  <p className="px-3 pt-2 pb-1 text-[11px] font-bold tracking-wide text-muted-foreground/80">
                    {l.group}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => go(l.href)}
                  onMouseEnter={() => setCursor(i)}
                  className={cn(
                    "group/nav flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-all",
                    i === cursor
                      ? "bg-muted text-foreground motion-safe:translate-x-0.5"
                      : "text-muted-foreground",
                  )}
                >
                  <l.icon
                    className={cn(
                      "size-4 transition-transform",
                      i === cursor && "scale-110 text-primary",
                    )}
                  />
                  <span className="flex-1">{l.label}</span>
                  <Kbd>g {l.key}</Kbd>
                  <ArrowRight
                    aria-hidden="true"
                    className={cn(
                      "size-3.5 transition-all",
                      i === cursor
                        ? "translate-x-0 opacity-100"
                        : "-translate-x-1 opacity-0",
                    )}
                  />
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      {/* Shortcuts help */}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Keyboard shortcuts</DialogTitle>
            <DialogDescription>
              Form fields ke andar shortcuts band rehte hain.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1 text-sm">
            <p className="flex items-center justify-between rounded-lg px-2 py-1.5">
              <span>Quick jump</span>
              <span className="flex gap-1">
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
                <span className="text-xs text-muted-foreground">or</span>
                <Kbd>/</Kbd>
              </span>
            </p>
            <p className="flex items-center justify-between rounded-lg px-2 py-1.5">
              <span>This help</span>
              <Kbd>?</Kbd>
            </p>
            <p className="flex items-center justify-between rounded-lg px-2 py-1.5">
              <span>Toggle sidebar</span>
              <span className="flex gap-1">
                <Kbd>Ctrl</Kbd>
                <Kbd>B</Kbd>
              </span>
            </p>
          </div>
          <ul className="grid max-h-64 grid-cols-1 gap-x-6 gap-y-0.5 overflow-y-auto sm:grid-cols-2">
            {flat.map((l) => (
              <li
                key={l.href}
                className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2">
                  <l.icon className="size-4 text-muted-foreground" />
                  {l.label}
                </span>
                <Kbd>g {l.key}</Kbd>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
