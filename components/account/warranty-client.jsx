"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadError, LoadingList } from "@/components/account/data-states";
import { useAuth } from "@/features/auth/auth-provider";
import { useOwnData } from "@/hooks/use-own-data";
import { formatDate } from "@/lib/utils/format";
import { listMyWarranties } from "@/services/firebase/account";

const VARIANT = { active: "mint", expired: "secondary", void: "outline" };

export function WarrantyClient() {
  const { user } = useAuth();
  const { status, data } = useOwnData(() => listMyWarranties(user.uid), [user.uid]);
  if (status === "loading") return <LoadingList />;
  if (status === "error") return <LoadError />;
  if (data.length === 0) {
    return <EmptyState icon={ShieldCheck} title="No warranties yet" description="Your warranty starts once the shop registers your device's IMEI after you buy it." href="/shop" actionLabel="Browse products" />;
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {data.map((w) => (
        <li key={w.id}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-base">
                {w.productName}
                <Badge variant={VARIANT[w.status]}>{w.status}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-mono text-xs text-muted-foreground">IMEI {w.imei}</p>
              <p>Valid from {w.startAt ? formatDate(w.startAt) : "-"} to <span className="font-semibold">{w.endsAt ? formatDate(w.endsAt) : "-"}</span></p>
              <p className="text-xs text-muted-foreground">Order {w.orderReference}</p>
              {w.status === "active" && (
                <Link href={`/account/repairs?imei=${w.imei}&model=${encodeURIComponent(w.productName)}`} className="inline-block pt-2 text-xs font-semibold text-primary hover:underline">
                  Book a warranty repair
                </Link>
              )}
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
