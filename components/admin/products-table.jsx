"use client";

import { apiUrl } from "@/services/firebase/tenant-path";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  createProductAction,
  deleteProductAction,
  saveProductAction,
} from "@/app/admin/actions";
import { PRODUCT_CONDITIONS, productSchema } from "@/lib/validations/admin";
import { formatPrice } from "@/lib/utils/format";

const num = (v) => (v === "" ? Number.NaN : Number(v));
const numValue = (v) =>
  v === null || v === undefined || Number.isNaN(v) ? "" : v;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const EMPTY = {
  name: "",
  brand: "",
  category: "smartphones",
  condition: "New",
  basePrice: Number.NaN,
  compareAtPrice: null,
  stock: 0,
  badge: "",
  summary: "",
  description: "",
  warranty: "",
  images: [],
  colors: [{ name: "Black", hex: "#1a1a2e" }],
  ramOptions: [],
  storageOptions: [],
  specs: [],
  highlights: [],
  status: "active",
  featured: false,
  bestseller: false,
};

function toForm(p) {
  return {
    name: p.name,
    brand: p.brandName || p.brand,
    category: p.category,
    condition: p.condition ?? "New",
    basePrice: p.basePrice,
    compareAtPrice: p.compareAtPrice ?? null,
    stock: p.stock ?? 0,
    badge: p.badge ?? "",
    summary: p.summary ?? "",
    description: p.description ?? "",
    warranty: p.warranty ?? "",
    images: (p.images ?? []).map((url) => ({ url })),
    colors: p.colors?.length
      ? p.colors.map(({ name, hex }) => ({ name, hex }))
      : EMPTY.colors,
    ramOptions: (p.ramOptions ?? []).map(({ value, delta }) => ({
      value,
      delta,
    })),
    storageOptions: (p.storageOptions ?? []).map(({ value, delta }) => ({
      value,
      delta,
    })),
    specs: Object.entries(p.specs ?? {}).map(([key, value]) => ({
      key,
      value: String(value),
    })),
    highlights: (p.highlights ?? []).map((text) => ({ text })),
    status: p.status ?? "active",
    featured: !!p.featured,
    bestseller: !!p.bestseller,
  };
}

// Image link ka chhota preview (link galat ho to khud chhup jata hai).
function ImagePreview({ control, name }) {
  const url = useWatch({ control, name });
  const ok =
    typeof url === "string" &&
    (/^https?:\/\//i.test(url) || url.startsWith("/"));
  if (!ok) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={url}
      src={url}
      alt=""
      loading="lazy"
      onError={(e) => (e.currentTarget.style.display = "none")}
      className="size-16 rounded-lg border bg-muted object-contain"
    />
  );
}

// Hex code ke saath rang ka dabba.
function ColorSwatch({ control, name }) {
  const hex = useWatch({ control, name });
  const ok =
    typeof hex === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex.trim());
  return (
    <span
      aria-hidden="true"
      className="mb-px inline-block size-9 shrink-0 rounded-md border"
      style={{ background: ok ? hex.trim() : "transparent" }}
    />
  );
}

// Repeating rows (images, colours, RAM, storage, specs, highlights) ke liye common section. `max` ho to us se zyada rows nahi.
function RowsSection({
  control,
  name,
  legend,
  hint,
  addLabel,
  blank,
  render,
  isSubmitting,
  max,
}) {
  const { fields, append, remove } = useFieldArray({ control, name });
  const atMax = !!max && fields.length >= max;
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      {hint && <FieldDescription>{hint}</FieldDescription>}
      <div className="space-y-2">
        {fields.map((f, i) => (
          <div key={f.id} className="flex items-start gap-2">
            <div className="grid flex-1 gap-2 sm:grid-cols-2">{render(i)}</div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${legend} ${i + 1}`}
              onClick={() => remove(i)}
              disabled={isSubmitting}
            >
              <X className="size-4" />
            </Button>
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() => append(blank)}
        disabled={isSubmitting || atMax}
      >
        <Plus className="size-4" />{" "}
        {atMax ? `Maximum ${max} reached` : addLabel}
      </Button>
    </FieldSet>
  );
}

function ProductFormDialog({ product, categories, onClose }) {
  const router = useRouter();
  const editing = !!product;
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: product ? toForm(product) : EMPTY,
  });

  // Band karte waqt: agar kuch badla hua hai to pehle poochho, warna sab likha hua chala jata hai.
  function tryClose() {
    if (isSubmitting) return;
    if (isDirty && !window.confirm("Discard your changes?")) return;
    onClose();
  }

  async function onSubmit(values) {
    try {
      const res = editing
        ? await saveProductAction(product.id, values)
        : await createProductAction(values);
      if (!res?.ok)
        return toast.error(
          res?.error ?? "Could not save the product. Try again.",
        );
      toast.success(
        editing ? `${values.name} updated.` : `${values.name} added.`,
      );
      onClose();
      router.refresh();
    } catch {
      toast.error(
        "Could not save the product. Check your connection and try again.",
      );
    }
  }

  const [uploading, setUploading] = useState(null);
  async function upload(i, file) {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type))
      return toast.error("Use a JPG, PNG or WebP image.");
    if (file.size > MAX_IMAGE_BYTES)
      return toast.error("That image is larger than 2 MB. Pick a smaller one.");
    setUploading(i);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(apiUrl("/api/admin/upload"), {
        method: "POST",
        body: fd,
      });
      const out = await res
        .json()
        .catch(() => ({ ok: false, error: "Upload failed." }));
      if (!out.ok) return toast.error(out.error);
      setValue(`images.${i}.url`, out.url, {
        shouldValidate: true,
        shouldDirty: true,
      });
      toast.success("Image uploaded.");
    } catch {
      toast.error("Upload failed. Check your connection.");
    } finally {
      setUploading(null);
    }
  }

  const txt = (name, label, { placeholder, id } = {}) => (
    <Controller
      key={name}
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`pf-${id ?? name}`}>{label}</FieldLabel>
          <Input
            {...field}
            value={field.value ?? ""}
            id={`pf-${id ?? name}`}
            placeholder={placeholder}
            aria-invalid={fieldState.invalid}
            disabled={isSubmitting}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
  const numField = (name, label, { nullable, hint } = {}) => (
    <Controller
      key={name}
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`pf-${name}`}>{label}</FieldLabel>
          <Input
            id={`pf-${name}`}
            inputMode="numeric"
            value={numValue(field.value)}
            onChange={(e) =>
              field.onChange(
                e.target.value === ""
                  ? nullable
                    ? null
                    : Number.NaN
                  : num(e.target.value),
              )
            }
            onBlur={field.onBlur}
            aria-invalid={fieldState.invalid}
            disabled={isSubmitting}
          />
          {hint && <FieldDescription>{hint}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
  const selectField = (name, label, options) => (
    <Controller
      key={name}
      name={name}
      control={control}
      render={({ field }) => (
        <Field>
          <FieldLabel htmlFor={`pf-${name}`}>{label}</FieldLabel>
          <Select
            value={field.value}
            onValueChange={field.onChange}
            disabled={isSubmitting}
          >
            <SelectTrigger id={`pf-${name}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
    />
  );
  const area = (name, label, rows) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`pf-${name}`}>{label}</FieldLabel>
          <Textarea
            {...field}
            value={field.value ?? ""}
            id={`pf-${name}`}
            rows={rows}
            aria-invalid={fieldState.invalid}
            disabled={isSubmitting}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
  const rows = { control, isSubmitting };
  const sw = (name, label) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Field orientation="horizontal">
          <Switch
            id={`pf-${name}`}
            checked={field.value}
            onCheckedChange={field.onChange}
            disabled={isSubmitting}
          />
          <FieldLabel htmlFor={`pf-${name}`} className="font-normal">
            {label}
          </FieldLabel>
        </Field>
      )}
    />
  );

  return (
    <Dialog open onOpenChange={(open) => !open && tryClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? `Edit ${product.name}` : "Add product"}
          </DialogTitle>
          <DialogDescription>
            Prices are whole PKR. Everything you enter here is exactly what
            customers see in the store.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {txt("name", "Product name", { placeholder: "Samsung Galaxy A55" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {txt("brand", "Brand", { placeholder: "Samsung" })}
              {selectField(
                "category",
                "Category",
                (categories.some((c) => c.slug === product?.category) ||
                !product
                  ? categories
                  : [
                      ...categories,
                      {
                        slug: product.category,
                        name: `${product.category} (not in list)`,
                      },
                    ]
                ).map((c) => [c.slug, c.name]),
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {numField("basePrice", "Price (Rs.)")}
              {numField("compareAtPrice", "Compare-at price", {
                nullable: true,
                hint: "Optional, shows a discount",
              })}
              {numField("stock", editing ? "Stock" : "Opening stock")}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {selectField(
                "condition",
                "Condition",
                PRODUCT_CONDITIONS.map((c) => [c, c]),
              )}
              {txt("badge", "Badge (optional)", { placeholder: "New arrival" })}
              {txt("warranty", "Warranty (optional)", {
                placeholder: "1 year official",
              })}
            </div>
            {txt("summary", "Short summary", {
              placeholder: "One line shown on product cards",
            })}
            {area("description", "Description", 4)}

            <RowsSection
              {...rows}
              name="images"
              legend="Images"
              max={6}
              hint="Upload a photo (JPG, PNG or WebP, max 2 MB) or paste an https link. Up to 6; the first is the main photo. Without any, a device illustration is shown."
              addLabel="Add image"
              blank={{ url: "" }}
              render={(i) => (
                <div className="grid gap-2 sm:col-span-2">
                  {txt(`images.${i}.url`, `Image ${i + 1} link`, {
                    placeholder: "https://...",
                    id: `img${i}`,
                  })}
                  <div className="flex items-center gap-3">
                    <Input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={`Upload image ${i + 1}`}
                      disabled={isSubmitting || uploading !== null}
                      onChange={(e) => {
                        upload(i, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <ImagePreview control={control} name={`images.${i}.url`} />
                  </div>
                  {uploading === i && (
                    <p
                      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                      aria-live="polite"
                    >
                      <Loader2 className="size-3 animate-spin" /> Uploading...
                    </p>
                  )}
                </div>
              )}
            />
            <RowsSection
              {...rows}
              name="colors"
              legend="Colours"
              hint="Customers pick one of these on the product page."
              addLabel="Add colour"
              blank={{ name: "", hex: "#1a1a2e" }}
              render={(i) => (
                <>
                  {txt(`colors.${i}.name`, "Name", {
                    placeholder: "Black",
                    id: `cn${i}`,
                  })}
                  <div className="flex items-end gap-2">
                    <div className="min-w-0 flex-1">
                      {txt(`colors.${i}.hex`, "Hex", {
                        placeholder: "#1a1a2e",
                        id: `ch${i}`,
                      })}
                    </div>
                    <ColorSwatch control={control} name={`colors.${i}.hex`} />
                  </div>
                </>
              )}
            />
            <RowsSection
              {...rows}
              name="ramOptions"
              legend="RAM options"
              hint="First option is the base price; 'Extra price' is added for the others."
              addLabel="Add RAM option"
              blank={{ value: 8, delta: 0 }}
              render={(i) => (
                <>
                  {numField(`ramOptions.${i}.value`, "RAM (GB)")}
                  {numField(`ramOptions.${i}.delta`, "Extra price (Rs.)")}
                </>
              )}
            />
            <RowsSection
              {...rows}
              name="storageOptions"
              legend="Storage options"
              addLabel="Add storage option"
              blank={{ value: 128, delta: 0 }}
              render={(i) => (
                <>
                  {numField(`storageOptions.${i}.value`, "Storage (GB)")}
                  {numField(`storageOptions.${i}.delta`, "Extra price (Rs.)")}
                </>
              )}
            />
            <RowsSection
              {...rows}
              name="specs"
              legend="Specifications"
              hint='Shown in the Specifications tab, e.g. Display / 6.6" AMOLED.'
              addLabel="Add specification"
              blank={{ key: "", value: "" }}
              render={(i) => (
                <>
                  {txt(`specs.${i}.key`, "Name", {
                    placeholder: "Display",
                    id: `sk${i}`,
                  })}
                  {txt(`specs.${i}.value`, "Value", {
                    placeholder: "6.6 inch AMOLED",
                    id: `sv${i}`,
                  })}
                </>
              )}
            />
            <RowsSection
              {...rows}
              name="highlights"
              legend="Highlights"
              hint="Short bullet points shown near the price."
              addLabel="Add highlight"
              blank={{ text: "" }}
              render={(i) => (
                <div className="sm:col-span-2">
                  {txt(`highlights.${i}.text`, `Highlight ${i + 1}`, {
                    id: `hl${i}`,
                  })}
                </div>
              )}
            />

            {selectField("status", "Status", [
              ["active", "Active (visible in store)"],
              ["draft", "Draft (hidden)"],
            ])}
            <div className="flex flex-wrap gap-6">
              {sw("featured", "Featured")}
              {sw("bestseller", "Best seller")}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={tryClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                {editing ? "Save changes" : "Add product"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ product, onClose }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    try {
      const res = await deleteProductAction({ productId: product.id });
      if (!res?.ok)
        return toast.error(
          res?.error ?? "Could not delete the product. Try again.",
        );
      toast.success(`${product.name} deleted.`);
      onClose();
      router.refresh();
    } catch {
      toast.error(
        "Could not delete the product. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {product.name}?</DialogTitle>
          <DialogDescription>
            This removes the product and its stock. Past orders keep their own
            copy of the name and price. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={confirm}
            disabled={busy}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ProductsTable({ products, categories = [], editable }) {
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return products;
    return products.filter((p) =>
      `${p.name} ${p.brand} ${p.category} ${p.status}`
        .toLowerCase()
        .includes(needle),
    );
  }, [products, q]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {products.length > 0 ? (
          <div className="relative w-full sm:w-72">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="pl-9"
            />
          </div>
        ) : (
          <span />
        )}
        {editable && (
          <Button type="button" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Add product
          </Button>
        )}
      </div>

      {products.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No products yet. Use &quot;Add product&quot; to create your first one.
        </p>
      ) : (
        <Card className="py-2">
          <div className="overflow-x-auto px-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead>Status</TableHead>
                  {editable && (
                    <TableHead className="text-right">Actions</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={editable ? 5 : 4}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      No products match &quot;{q}&quot;. Try a name, brand or
                      category.
                    </TableCell>
                  </TableRow>
                )}
                {shown.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.brand} &middot; {p.category}
                      </p>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatPrice(p.basePrice)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={
                          p.stock <= 5 ? "font-bold text-destructive" : ""
                        }
                      >
                        {p.stock}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={p.status === "active" ? "mint" : "secondary"}
                      >
                        {p.status}
                      </Badge>
                    </TableCell>
                    {editable && (
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => setEditing(p)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => setDeleting(p)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
      {creating && (
        <ProductFormDialog
          categories={categories}
          onClose={() => setCreating(false)}
        />
      )}
      {deleting && (
        <DeleteDialog product={deleting} onClose={() => setDeleting(null)} />
      )}
      {editing && (
        <ProductFormDialog
          key={editing.id}
          product={editing}
          categories={categories}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
