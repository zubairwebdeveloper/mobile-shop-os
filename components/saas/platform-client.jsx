"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, Boxes, Check, CircleDollarSign, Clock, Copy, Power, ShoppingBag, Store } from "lucide-react";
import { toast } from "sonner";
import { platformLogoutAction, setStatusAction } from "@/app/saas/actions";
import { CreateShopDialog } from "@/components/saas/create-shop-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PLAN_IDS, PLANS } from "@/lib/saas/plans";
import { CountUp } from "@/components/animations/count-up";
import { Reveal } from "@/components/animations/reveal";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { cn } from "@/lib/utils";

const TONE = { active: "default", trial: "secondary", suspended: "destructive" };
const day = (iso) => (iso ? iso.slice(0, 10) : "-");
const money = (n) => `Rs. ${Number(n).toLocaleString("en-PK")}`;

// `count` number ho to ginti animate hoti hai (prefix/suffix ke saath); warna `value` text jaisa hai.
function Stat({ label, value, count, prefix, hint, icon: Icon }) {
  return (
    <Tilt3D className="rounded-xl" max={5}>
      <Card className="h-full gap-1 py-4">
        <CardHeader className="pb-0">
          <CardDescription className="flex items-center justify-between">{label}{Icon && <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>}</CardDescription>
          <CardTitle className="text-2xl">{typeof count === "number" ? <CountUp value={count} prefix={prefix} /> : value}</CardTitle>
        </CardHeader>
        {hint && <CardContent className="text-xs text-muted-foreground">{hint}</CardContent>}
      </Card>
    </Tilt3D>
  );
}

function CopyLink({ slug }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/shop/${slug}`);
      setDone(true);
      setTimeout(() => setDone(false), 1400);
    } catch {
      toast.error("Could not copy the link.");
    }
  }
  return (
    <Button type="button" variant="ghost" size="icon-sm" onClick={copy} aria-label={`Copy store link for ${slug}`}>
      {done ? <Check className="text-primary" /> : <Copy />}
    </Button>
  );
}

const SORTS = {
  newest: ["Newest first", (a, b) => String(b.createdAt).localeCompare(String(a.createdAt))],
  name: ["Name A-Z", (a, b) => String(a.name).localeCompare(String(b.name))],
  orders: ["Most orders", (a, b) => (b.usage?.ordersThisMonth ?? 0) - (a.usage?.ordersThisMonth ?? 0)],
  products: ["Most products", (a, b) => (b.usage?.products ?? 0) - (a.usage?.products ?? 0)],
};

export function PlatformClient({ admin, totals, shops, rootDomain }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [plan, setPlan] = useState("all");
  const [sort, setSort] = useState("newest");
  const searchRef = useRef(null);
  const [toggling, setToggling] = useState(null); // { shop, enable }
  const [busy, setBusy] = useState(false);

  async function confirmToggle() {
    const { shop, enable } = toggling;
    setBusy(true);
    const res = await setStatusAction({ tenantId: shop.id, status: enable ? (shop.plan_.trial ? "trial" : "active") : "suspended" });
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(enable ? `${shop.name} enabled.` : `${shop.name} disabled.`);
    setToggling(null);
    router.refresh();
  }

  // "/" = search par focus (form fields ke bahar), Esc = search saaf.
  useEffect(() => {
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return shops
      .filter(
      (s) =>
        (status === "all" || s.status === status) &&
        (plan === "all" || s.plan === plan) &&
        (!needle || [s.name, s.slug, s.ownerEmail, ...s.domains].some((x) => String(x).toLowerCase().includes(needle))),
    )
      .sort(SORTS[sort][1]);
  }, [shops, q, status, plan, sort]);

  const counts = useMemo(() => {
    const c = { all: shops.length, trial: 0, active: 0, suspended: 0 };
    for (const s of shops) if (s.status in c) c[s.status]++;
    return c;
  }, [shops]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Platform</h1>
          <p className="text-muted-foreground text-sm">Signed in as {admin.email}</p>
        </div>
        <div className="flex gap-2">
          <CreateShopDialog rootDomain={rootDomain} />
          <Link href="/platform/activity" className="group/a inline-flex h-8 items-center gap-1.5 self-center rounded-lg border px-3 text-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-muted"><Activity className="size-4" /> Activity <ArrowRight className="size-3.5 -ml-1 w-0 opacity-0 transition-all duration-200 group-hover/a:ml-0 group-hover/a:w-3.5 group-hover/a:opacity-100" /></Link>
          <Button variant="outline" size="sm" onClick={async () => { await platformLogoutAction(); router.replace("/login"); }}>Sign out</Button>
        </div>
      </div>

      {totals && (
        <section aria-label="Overview" className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Stat icon={Store} label="Shops" count={totals.shops} hint={`${totals.new7} new this week, ${totals.new30} this month`} />
          <Stat icon={Clock} label="Active / Trial" value={`${totals.active} / ${totals.trial}`} hint={`${totals.endingSoon} trial(s) ending in 3 days`} />
          <Stat icon={Power} label="Disabled / Expired" value={`${totals.suspended} / ${totals.expired}`} hint="Expired = downgraded to Starter" />
          <Stat icon={CircleDollarSign} label="Monthly recurring" count={Number(totals.mrr) || 0} prefix="Rs. " hint="Active paid plans (estimate)" />
          <Stat icon={ShoppingBag} label="Orders this month" count={Number(totals.ordersThisMonth) || 0} hint="All shops" />
          <Stat icon={Boxes} label="Products listed" count={Number(totals.products) || 0} hint="All shops" />
        </section>
      )}

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          Search <span className="sr-only">(press / to focus)</span>
          <span className="relative">
            <Input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQ("")} placeholder="Name, address, owner email" className="w-64 pr-8" />
            <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border bg-muted px-1.5 text-[10px] font-bold text-muted-foreground sm:block">/</kbd>
          </span>
        </label>
        <div role="group" aria-label="Status" className="flex flex-wrap gap-1.5 pb-0.5">
          {["all", "trial", "active", "suspended"].map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={status === st}
              onClick={() => setStatus(st)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5",
                status === st ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
              )}
            >
              {st === "suspended" ? "disabled" : st} <span className="opacity-70">{counts[st]}</span>
            </button>
          ))}
        </div>
        <label className="grid gap-1 text-sm">
          Plan
          <select className="border-input bg-background h-9 rounded-md border px-2" value={plan} onChange={(e) => setPlan(e.target.value)}>
            {["all", ...PLAN_IDS].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Sort
          <select className="border-input bg-background h-9 rounded-md border px-2" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
        <p className="text-muted-foreground ml-auto text-sm" aria-live="polite">{rows.length} of {shops.length} shops</p>
      </div>

      {shops.length === 0 ? (
        <p className="text-muted-foreground">No shops yet. Shops appear here as owners sign up.</p>
      ) : (
        <Reveal y={16}>
        <Card className="py-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shop</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead className="text-right">Products</TableHead>
                <TableHead className="text-right">Orders (month)</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-center">Enabled</TableHead>
                <TableHead className="text-right">Manage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">No shops match these filters.</TableCell>
                </TableRow>
              )}
              {rows.map((s) => (
                <TableRow key={s.id} className="group/row transition-colors">
                  <TableCell>
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-muted-foreground text-xs">/shop/{s.slug} - {s.ownerEmail || "no owner email"}</p>
                  </TableCell>
                  <TableCell><Badge variant={TONE[s.status] ?? "secondary"}>{s.status === "suspended" ? "disabled" : s.status}</Badge></TableCell>
                  <TableCell>
                    {PLANS[s.plan]?.name ?? s.plan}
                    {s.plan_.trial && <span className="text-muted-foreground text-xs"> (trial {s.plan_.daysLeft}d)</span>}
                    {s.plan_.expired && <span className="text-destructive text-xs"> (expired)</span>}
                  </TableCell>
                  <TableCell className="text-right">{s.usage.products}</TableCell>
                  <TableCell className="text-right">{s.usage.ordersThisMonth} / {s.plan_.limits?.ordersPerMonth ?? 0}</TableCell>
                  <TableCell>{day(s.createdAt)}</TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={s.status !== "suspended"}
                      onCheckedChange={(v) => setToggling({ shop: s, enable: v })}
                      aria-label={`${s.status === "suspended" ? "Enable" : "Disable"} ${s.name}`}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="inline-flex items-center gap-1">
                      <CopyLink slug={s.slug} />
                      <Link href={`/platform/shops/${s.id}`} className="group/o inline-flex items-center gap-1 text-sm font-semibold text-primary">
                        <span className="relative">
                          Open
                          <span aria-hidden="true" className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/o:scale-x-100" />
                        </span>
                        <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/o:translate-x-1" />
                      </Link>
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        </Reveal>
      )}
      {toggling && (
        <Dialog open onOpenChange={(o) => !o && !busy && setToggling(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{toggling.enable ? "Enable" : "Disable"} {toggling.shop.name}?</DialogTitle>
              <DialogDescription>
                {toggling.enable
                  ? "The storefront and admin panel will work again."
                  : "The storefront and admin panel go offline immediately (within ~15 seconds). Data is kept and you can enable the shop again any time."}
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setToggling(null)} disabled={busy}>Cancel</Button>
              <Button type="button" variant={toggling.enable ? "default" : "destructive"} onClick={confirmToggle} disabled={busy}>
                {toggling.enable ? "Enable shop" : "Disable shop"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}
