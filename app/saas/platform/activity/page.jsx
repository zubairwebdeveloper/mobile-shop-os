import Link from "next/link";
import { requirePlatformPage } from "@/lib/auth/platform-session";
import { listPlatformAudit } from "@/services/server/platform-data";

export const metadata = { title: "Platform activity", robots: { index: false } };

export default async function ActivityPage() {
  await requirePlatformPage();
  const rows = await listPlatformAudit(100);
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/platform" className="text-sm text-primary underline">&larr; All shops</Link>
      <h1 className="mt-3 mb-6 text-2xl font-bold">Platform activity</h1>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">No activity yet.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <span>
                <span className="font-mono font-semibold">{r.action}</span> {r.target && <>on <span className="font-semibold">{r.target}</span></>}
                {!r.ok && <span className="ml-2 text-destructive">failed{r.note ? ` (${r.note})` : ""}</span>}
              </span>
              <span className="text-muted-foreground">{r.by} - {r.at ? new Date(r.at).toLocaleString("en-PK") : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
