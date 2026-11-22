"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SelectField, TextField } from "@/components/admin/form-fields";
import { useListFilter } from "@/components/admin/list-filter";
import { addDeviceAction } from "@/app/admin/shop-actions";
import { deviceSchema } from "@/lib/validations/shop";
import { formatPrice } from "@/lib/utils/format";

const textOf = (d) => `${d.imei} ${d.serial} ${d.productName} ${d.status}`;
const VARIANT = { in_stock: "mint", sold: "secondary", returned: "outline", repair: "outline" };

export function DevicesClient({ devices, products, editable }) {
  const router = useRouter();
  const { filtered, input } = useListFilter(devices, textOf);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(deviceSchema), defaultValues: { productId: "", imei: "", serial: "", costPrice: Number.NaN } });

  async function onSubmit(values) {
    const res = await addDeviceAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Device registered.");
    reset();
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="space-y-3">
        {input}
        <Card className="py-2">
          <div className="overflow-x-auto px-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>IMEI / Serial</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-muted-foreground">No devices found.</TableCell>
                  </TableRow>
                )}
                {filtered.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <p className="font-mono text-sm font-semibold">{d.imei}</p>
                      {d.serial && <p className="text-xs text-muted-foreground">SN {d.serial}</p>}
                    </TableCell>
                    <TableCell>{d.productName}</TableCell>
                    <TableCell className="text-right">{formatPrice(d.costPrice)}</TableCell>
                    <TableCell>
                      <Badge variant={VARIANT[d.status] ?? "secondary"}>{d.status.replace("_", " ")}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {editable && (
        <Card className="h-fit">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <CardHeader>
              <CardTitle className="text-base">Register device</CardTitle>
              <CardDescription>For stock you already own. Does not change the stock count; use Purchases for new stock.</CardDescription>
            </CardHeader>
            <CardContent className="mt-4">
              <FieldGroup>
                <SelectField control={control} name="productId" label="Product" options={products.map((p) => ({ value: p.id, label: p.name }))} disabled={isSubmitting} />
                <TextField control={control} name="imei" label="IMEI" inputMode="numeric" maxLength={15} disabled={isSubmitting} />
                <TextField control={control} name="serial" label="Serial number (optional)" disabled={isSubmitting} />
                <TextField control={control} name="costPrice" label="Cost price (Rs.)" numeric disabled={isSubmitting} />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                  Register
                </Button>
              </FieldGroup>
            </CardContent>
          </form>
        </Card>
      )}
    </div>
  );
}
