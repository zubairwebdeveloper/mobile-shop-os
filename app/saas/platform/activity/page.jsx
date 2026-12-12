import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CircleCheck,
  Clock,
  Users,
} from "lucide-react";
import { ActivityList } from "@/components/saas/activity-list";
import { CountUp } from "@/components/animations/count-up";
import { Reveal } from "@/components/animations/reveal";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { requirePlatformPage } from "@/lib/auth/platform-session";
import { listPlatformAudit } from "@/services/server/platform-data";

export const metadata = {
  title: "Platform activity",
  robots: { index: false },
};

export default async function ActivityPage() {
  await requirePlatformPage();
  // Sirf plain fields client ko bhejte hain (Firestore Timestamp jaisi cheezen serialize nahi hotin).
  const rows = (await listPlatformAudit(100)).map((r) => ({
    id: r.id,
    action: String(r.action ?? ""),
    target: r.target ? String(r.target) : "",
    by: String(r.by ?? ""),
    ok: r.ok !== false,
    note: r.note ? String(r.note) : "",
    at: typeof r.at === "string" ? r.at : null,
  }));

  // Sirf asli numbers: in hi 100 rows se.
  const failed = rows.filter((r) => !r.ok).length;
  const admins = new Set(rows.map((r) => r.by).filter(Boolean)).size;
  const times = rows
    .map((r) => r.at)
    .filter(Boolean)
    .sort();
  const latest = times.length ? times[times.length - 1] : null;
  const latestText = latest
    ? `${String(latest).replace("T", " ").slice(0, 16)} UTC`
    : null;

  const stats = [
    {
      icon: Activity,
      label: "Actions shown",
      node: <CountUp value={rows.length} />,
      tone: "bg-primary/10 text-primary",
    },
    {
      icon: CircleCheck,
      label: "Succeeded",
      node: <CountUp value={rows.length - failed} />,
      tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      icon: AlertTriangle,
      label: "Failed",
      node: <CountUp value={failed} />,
      tone: failed
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground",
    },
    {
      icon: Users,
      label: "Admins",
      node: <CountUp value={admins} />,
      tone: "bg-primary/10 text-primary",
    },
  ];

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link
        href="/platform"
        className="group/aw inline-flex items-center gap-1 text-sm font-semibold text-primary"
      >
        <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover/aw:-translate-x-1" />
        <span className="relative">
          All shops
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/aw:scale-x-100"
          />
        </span>
      </Link>

      <Reveal y={12}>
        <div className="relative mt-4 overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-card to-card p-6">
          <span
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-primary/15 blur-3xl"
          />
          <h1 className="relative text-2xl font-extrabold tracking-tight sm:text-3xl">
            Platform activity
          </h1>
          <p className="relative mt-1 text-sm text-muted-foreground">
            Latest 100 actions by platform admins. Times are in UTC.
          </p>
          {latestText && (
            <p className="relative mt-3 inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium">
              <Clock className="size-3.5 text-primary" aria-hidden="true" />{" "}
              Latest action: {latestText}
            </p>
          )}
        </div>
      </Reveal>

      {rows.length > 0 && (
        <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(({ icon: Icon, label, node, tone }, i) => (
            <Reveal key={label} delay={i * 0.05} y={12} className="h-full">
              <Tilt3D className="rounded-2xl" max={5}>
                <div className="flex h-full items-center gap-3 rounded-2xl border bg-card p-4">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}
                    style={{ transform: "translateZ(20px)" }}
                  >
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <dd className="font-heading text-2xl font-extrabold tabular-nums">
                      {node}
                    </dd>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                  </div>
                </div>
              </Tilt3D>
            </Reveal>
          ))}
        </dl>
      )}

      <div className="mt-6">
        {rows.length === 0 ? (
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-dashed bg-card p-8 text-center">
              <span className="mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <Activity className="size-5" aria-hidden="true" />
              </span>
              <p className="font-semibold">No activity yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Actions by platform admins will appear here as they happen.
              </p>
            </div>
          </Reveal>
        ) : (
          <ActivityList rows={rows} />
        )}
      </div>
    </main>
  );
}
