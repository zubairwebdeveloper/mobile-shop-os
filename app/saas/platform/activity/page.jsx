import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ActivityList } from "@/components/saas/activity-list";
import { requirePlatformPage } from "@/lib/auth/platform-session";
import { listPlatformAudit } from "@/services/server/platform-data";

export const metadata = { title: "Platform activity", robots: { index: false } };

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
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/platform" className="group/aw inline-flex items-center gap-1 text-sm font-semibold text-primary">
        <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover/aw:-translate-x-1" />
        <span className="relative">
          All shops
          <span aria-hidden="true" className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/aw:scale-x-100" />
        </span>
      </Link>
      <h1 className="mt-3 mb-1 text-2xl font-bold">Platform activity</h1>
      <p className="mb-6 text-sm text-muted-foreground">Latest 100 actions by platform admins. Times are in UTC.</p>
      {rows.length === 0 ? <p className="text-muted-foreground">No activity yet.</p> : <ActivityList rows={rows} />}
    </main>
  );
}
