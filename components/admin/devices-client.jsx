"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Loader2, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SelectField, TextField } from "@/components/admin/form-fields";
import { useListFilter } from "@/components/admin/list-filter";
import { addDeviceAction } from "@/app/admin/shop-actions";
import { deviceSchema } from "@/lib/validations/shop";
import { formatPrice } from "@/lib/utils/format";

const textOf = (d) => `${d.imei} ${d.serial} ${d.productName} ${d.status}`;
const VARIANT = {
  in_stock: "mint",
  sold: "secondary",
  returned: "outline",
  repair: "outline",
};
const LABEL = {
  in_stock: "In stock",
  sold: "Sold",
  returned: "Returned",
  repair: "In repair",
};
const statusText = (s) => LABEL[s] ?? String(s ?? "unknown").replace(/_/g, " ");

async function copyImei(imei) {
  try {
    await navigator.clipboard.writeText(imei);
    toast.success("IMEI copied.");
  } catch {
    toast.error("Could not copy. Select the IMEI and copy it manually.");
  }
}

export function DevicesClient({ devices, products, editable }) {
  const router = useRouter();
  const { filtered, input } = useListFilter(devices, textOf);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      productId: "",
      imei: "",
      serial: "",
      costPrice: Number.NaN,
    },
  });

  // Upar chhote summary chips: har status ke kitne devices hain.
  const counts = useMemo(() => {
    const c = {};
    for (const d of devices) c[d.status] = (c[d.status] ?? 0) + 1;
    return c;
  }, [devices]);

  async function onSubmit(values) {
    try {
      const res = await addDeviceAction(values);
      if (!res?.ok)
        return toast.error(
          res?.error ?? "Could not register the device. Try again.",
        );
      toast.success("Device registered.");
      reset();
      router.refresh();
    } catch {
      toast.error(
        "Could not register the device. Check your connection and try again.",
      );
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-3">
        {input}

        {devices.length > 0 && (
          <ul
            className="flex flex-wrap gap-2 text-xs"
            aria-label="Devices by status"
          >
            <li className="rounded-full border bg-card px-3 py-1 font-semibold">
              {devices.length} total
            </li>
            {Object.keys(LABEL).map((s) => (
              <li
                key={s}
                className="rounded-full border bg-card px-3 py-1 text-muted-foreground"
              >
                <span className="font-semibold text-foreground">
                  {counts[s] ?? 0}
                </span>{" "}
                {LABEL[s].toLowerCase()}
              </li>
            ))}
          </ul>
        )}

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
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={4} className="py-10 text-center">
                      <Smartphone
                        aria-hidden="true"
                        className="mx-auto mb-2 size-6 text-muted-foreground"
                      />
                      <p className="text-sm font-semibold">
                        {devices.length === 0
                          ? "No devices registered yet"
                          : "No devices match your search"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {devices.length === 0
                          ? editable
                            ? "Use the Register device form to add the first one."
                            : "Devices appear here once they are registered."
                          : "Try an IMEI, serial number, product name or status."}
                      </p>
                    </TableCell>
                  </TableRow>
                )}
                {filtered.map((d) => (
                  <TableRow key={d.id} className="transition-colors">
                    <TableCell>
                      <div className="group/imei flex items-center gap-1.5">
                        <p className="font-mono text-sm font-semibold">
                          {d.imei}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyImei(d.imei)}
                          aria-label={`Copy IMEI ${d.imei}`}
                          className="grid size-6 place-items-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover/imei:opacity-100 [@media(hover:none)]:opacity-100"
                        >
                          <Copy className="size-3.5" />
                        </button>
                      </div>
                      {d.serial && (
                        <p className="text-xs text-muted-foreground">
                          SN {d.serial}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>{d.productName}</TableCell>
                    <TableCell className="text-right">
                      {formatPrice(d.costPrice)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={VARIANT[d.status] ?? "secondary"}>
                        {statusText(d.status)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {editable && (
        <Card className="h-fit xl:sticky xl:top-20">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <CardHeader>
              <CardTitle className="text-base">Register device</CardTitle>
              <CardDescription>
                For stock you already own. Does not change the stock count; use
                Purchases for new stock.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-4">
              <FieldGroup>
                <SelectField
                  control={control}
                  name="productId"
                  label="Product"
                  options={products.map((p) => ({
                    value: p.id,
                    label: p.name,
                  }))}
                  disabled={isSubmitting}
                />
                <TextField
                  control={control}
                  name="imei"
                  label="IMEI"
                  inputMode="numeric"
                  maxLength={15}
                  disabled={isSubmitting}
                />
                <TextField
                  control={control}
                  name="serial"
                  label="Serial number (optional)"
                  disabled={isSubmitting}
                />
                <TextField
                  control={control}
                  name="costPrice"
                  label="Cost price (Rs.)"
                  numeric
                  disabled={isSubmitting}
                />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                  Register device
                </Button>
              </FieldGroup>
            </CardContent>
          </form>
        </Card>
      )}
    </div>
  );
}
