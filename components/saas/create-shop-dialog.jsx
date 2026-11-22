"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createShopAction } from "@/app/saas/actions";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signupSchema } from "@/lib/validations/tenant";

const slugify = (v) => v.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

export function CreateShopDialog({ rootDomain }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { control, handleSubmit, setValue, reset, formState: { isSubmitting, dirtyFields } } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { shopName: "", slug: "", ownerName: "", ownerEmail: "", password: "" },
  });

  async function onSubmit(values) {
    const res = await createShopAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success(`Shop created: ${res.data.host}`);
    reset();
    setOpen(false);
    router.refresh();
  }

  const text = (name, label, props = {}, description) => (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`cs-${name}`}>{label}</FieldLabel>
          {props.password ? <PasswordInput {...field} id={`cs-${name}`} autoComplete="new-password" /> : (
            <Input
              {...field}
              id={`cs-${name}`}
              {...props}
              onChange={(e) => {
                field.onChange(e);
                if (name === "shopName" && !dirtyFields.slug) setValue("slug", slugify(e.target.value));
              }}
            />
          )}
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}><Plus className="size-4" /> Create shop</Button>
      <Dialog open={open} onOpenChange={(o) => !isSubmitting && setOpen(o)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create a shop</DialogTitle>
            <DialogDescription>Starts a 14-day trial. Share the owner's email and password with them.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              {text("shopName", "Shop name", { placeholder: "Ali Mobiles" })}
              {text("slug", "Address", { placeholder: "ali-mobiles" }, `Shop opens at <address>.${rootDomain || "your-domain"}`)}
              {text("ownerName", "Owner name")}
              {text("ownerEmail", "Owner email", { type: "email", autoComplete: "off" })}
              {text("password", "Owner password", { password: true }, "At least 12 characters.")}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isSubmitting}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="size-4 animate-spin" />} Create shop</Button>
              </div>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
