"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, Boxes, CircleDollarSign, Clock, Power, ShoppingBag, Store } from "lucide-react";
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

const TONE = { active: "default", trial: "secondary", suspended: "destructive" };
const day = (iso) => (iso ? iso.slice(0, 10) : "-");
const money = (n) => `Rs. ${Number(n).toLocaleString("en-PK")}`;

function Stat({ label, value, hint, icon: Icon }) {
  return (
    <Card className="gap-1 py-4">
      <CardHeader className="pb-0">
        <CardDescription className="flex items-center justify-between">{label}{Icon && <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
      {hint && <CardContent className="text-xs text-muted-foreground">{hint}</CardContent>}
    </Card>
  );
}

export function PlatformClient({ admin, totals, shops, rootDomain }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [plan, setPlan] = useState("all");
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

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return shops.filter(
      (s) =>
        (status === "all" || s.status === status) &&
        (plan === "all" || s.plan === plan) &&
        (!needle || [s.name, s.slug, s.ownerEmail, ...s.domains].some((x) => String(x).toLowerCase().includes(needle))),
    );
  }, [shops, q, status, plan]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Platform</h1>
          <p className="text-muted-foreground text-sm">Signed in as {admin.email}</p>
        </div>
        <div className="flex gap-2">
          <CreateShopDialog rootDomain={rootDomain} />
          <Link href="/platform/activity" className="inline-flex h-8 items-center gap-1.5 self-center rounded-lg border px-3 text-sm hover:bg-muted"><Activity className="size-4" /> Activity</Link>
          <Button variant="outline" size="sm" onClick={async () => { await platformLogoutAction(); router.replace("/login"); }}>Sign out</Button>
        </div>
      </div>

      {totals && (
        <section aria-label="Overview" className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat icon={Store} label="Shops" value={totals.shops} hint={`${totals.new7} new this week, ${totals.new30} this month`} />
          <Stat icon={Clock} label="Active / Trial" value={`${totals.active} / ${totals.trial}`} hint={`${totals.endingSoon} trial(s) ending in 3 days`} />
          <Stat icon={Power} label="Disabled / Expired" value={`${totals.suspended} / ${totals.expired}`} hint="Expired = downgraded to Starter" />
          <Stat icon={CircleDollarSign} label="Monthly recurring" value={money(totals.mrr)} hint="Active paid plans (estimate)" />
          <Stat icon={ShoppingBag} label="Orders this month" value={totals.ordersThisMonth.toLocaleString("en-PK")} hint="All shops" />
          <Stat icon={Boxes} label="Products listed" value={totals.products.toLocaleString("en-PK")} hint="All shops" />
        </section>
      )}

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          Search
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, address, owner email" className="w-64" />
        </label>
        <label className="grid gap-1 text-sm">
          Status
          <select className="border-input bg-background h-9 rounded-md border px-2" value={status} onChange={(e) => setStatus(e.target.value)}>
            {["all", "trial", "active", "suspended"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Plan
          <select className="border-input bg-background h-9 rounded-md border px-2" value={plan} onChange={(e) => setPlan(e.target.value)}>
            {["all", ...PLAN_IDS].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <p className="text-muted-foreground ml-auto text-sm">{rows.length} of {shops.length} shops</p>
      </div>

      {shops.length === 0 ? (
        <p className="text-muted-foreground">No shops yet. Shops appear here as owners sign up.</p>
      ) : (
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
              {rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-muted-foreground text-xs">{s.slug}.{rootDomain} - {s.ownerEmail || "no owner email"}</p>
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
                    <Link href={`/platform/shops/${s.id}`} className="text-primary underline">Open</Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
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
