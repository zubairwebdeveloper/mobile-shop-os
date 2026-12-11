"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TextField } from "@/components/admin/form-fields";
import { createSupplierAction } from "@/app/admin/shop-actions";
import { supplierSchema } from "@/lib/validations/shop";

export function SuppliersClient({ suppliers, editable }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(supplierSchema),
    defaultValues: { name: "", phone: "", email: "", address: "", notes: "" },
  });

  async function onSubmit(values) {
    try {
      const res = await createSupplierAction(values);
      if (!res?.ok)
        return toast.error(
          res?.error ?? "Could not add the supplier. Try again.",
        );
      toast.success("Supplier added.");
      reset();
      router.refresh();
    } catch {
      toast.error(
        "Could not add the supplier. Check your connection and try again.",
      );
    }
  }

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return suppliers;
    return suppliers.filter((s) =>
      `${s.name} ${s.phone ?? ""} ${s.email ?? ""} ${s.address ?? ""} ${s.notes ?? ""}`
        .toLowerCase()
        .includes(needle),
    );
  }, [suppliers, q]);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-3">
        {suppliers.length > 0 && (
          <div className="relative sm:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search suppliers..."
              aria-label="Search suppliers"
              className="pl-9"
            />
          </div>
        )}
        <Card className="py-2">
          <div className="overflow-x-auto px-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Supplier</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={3}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      {suppliers.length === 0
                        ? editable
                          ? "No suppliers yet. Add one with the form to start recording purchases."
                          : "No suppliers yet."
                        : "No suppliers match your search."}
                    </TableCell>
                  </TableRow>
                )}
                {shown.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <p className="font-semibold">{s.name}</p>
                      {s.address && (
                        <p className="text-xs text-muted-foreground">
                          {s.address}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {s.phone && (
                        <a
                          href={`tel:${s.phone}`}
                          className="hover:text-primary hover:underline"
                        >
                          {s.phone}
                        </a>
                      )}
                      {s.phone && s.email && " · "}
                      {s.email && (
                        <a
                          href={`mailto:${s.email}`}
                          className="break-all hover:text-primary hover:underline"
                        >
                          {s.email}
                        </a>
                      )}
                    </TableCell>
                    <TableCell className="max-w-64 text-sm text-muted-foreground">
                      {s.notes}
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
              <CardTitle className="text-base">Add supplier</CardTitle>
              <CardDescription>Used when recording purchases.</CardDescription>
            </CardHeader>
            <CardContent className="mt-4">
              <FieldGroup>
                <TextField
                  control={control}
                  name="name"
                  label="Name"
                  disabled={isSubmitting}
                />
                <TextField
                  control={control}
                  name="phone"
                  label="Phone"
                  type="tel"
                  disabled={isSubmitting}
                />
                <TextField
                  control={control}
                  name="email"
                  label="Email"
                  type="email"
                  disabled={isSubmitting}
                />
                <TextField
                  control={control}
                  name="address"
                  label="Address"
                  disabled={isSubmitting}
                />
                <TextField
                  control={control}
                  name="notes"
                  label="Notes"
                  multiline
                  disabled={isSubmitting}
                />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                  Add supplier
                </Button>
              </FieldGroup>
            </CardContent>
          </form>
        </Card>
      )}
    </div>
  );
}
