"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useListFilter } from "@/components/admin/list-filter";
import { formatDate } from "@/lib/utils/format";

const textOf = (w) => `${w.imei} ${w.productName} ${w.customerName} ${w.customerPhone} ${w.orderReference} ${w.status}`;
const VARIANT = { active: "mint", expired: "secondary", void: "outline" };

export function WarrantiesClient({ warranties }) {
  const { filtered, input } = useListFilter(warranties, textOf);
  return (
    <div className="space-y-3">
      {input}
      <Card className="py-2">
        <div className="overflow-x-auto px-2">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Device</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Valid until</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">
                    No warranties yet. They are created when an IMEI is assigned to an order.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((w) => (
                <TableRow key={w.id}>
                  <TableCell>
                    <p className="font-semibold">{w.productName}</p>
                    <p className="font-mono text-xs text-muted-foreground">{w.imei}</p>
                  </TableCell>
                  <TableCell className="text-sm">
                    {w.customerName}
                    <span className="block text-xs text-muted-foreground">{w.customerPhone} · {w.orderReference}</span>
                  </TableCell>
                  <TableCell>{w.endsAt ? formatDate(w.endsAt) : "-"}</TableCell>
                  <TableCell>
                    <Badge variant={VARIANT[w.status]}>{w.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
