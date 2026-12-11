"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Loader2 } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createStaffAction,
  setStaffActiveAction,
  staffResetLinkAction,
  updateStaffAction,
} from "@/app/admin/staff-actions";
import {
  PERMISSIONS,
  ROLES,
  ROLE_DEFAULTS,
  ROLE_LABELS,
  SUPER_ONLY,
} from "@/lib/auth/rbac";
import { staffCreateSchema } from "@/lib/validations/staff";

const GRANTABLE = Object.keys(PERMISSIONS).filter(
  (p) => !SUPER_ONLY.includes(p),
);
const ROLE_CHOICES = ROLES.filter((r) => r !== "SUPER_ADMIN");
const sameSet = (a, b) =>
  a.length === b.length && a.every((x) => b.includes(x));

// Ek baar dikhne wala password-setup link. Copy button ke saath, aur dikhte hi screen par aa jata hai.
function LinkNotice({ link, onClose }) {
  const [copied, setCopied] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (link)
      box.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setCopied(false);
  }, [link]);
  if (!link) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("Link copied.");
    } catch {
      toast.error("Could not copy. Select the link and copy it manually.");
    }
  }

  return (
    <div
      ref={box}
      role="status"
      className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm"
    >
      <p className="font-semibold">
        Send this password-setup link to the staff member (shown once):
      </p>
      <p className="text-xs text-muted-foreground">
        Copy it before you click Done. It will not be shown again.
      </p>
      <div className="flex flex-wrap gap-2">
        <Input
          readOnly
          value={link}
          aria-label="Password setup link"
          onFocus={(e) => e.target.select()}
          className="min-w-0 flex-1 font-mono text-xs"
        />
        <Button type="button" size="sm" variant="outline" onClick={copy}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}{" "}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <Button type="button" size="sm" variant="ghost" onClick={onClose}>
        Done
      </Button>
    </div>
  );
}

function PermissionPicker({ value, onChange, disabled, defaults }) {
  const isDefault = defaults ? sameSet(value, defaults) : true;
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2" disabled={disabled}>
      <legend className="mb-1 flex w-full items-center justify-between gap-2 text-sm font-semibold">
        <span>
          Permissions{" "}
          <span className="font-normal text-muted-foreground">
            ({value.length} of {GRANTABLE.length})
          </span>
        </span>
        {defaults && !isDefault && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => onChange(defaults)}
          >
            Reset to role defaults
          </Button>
        )}
      </legend>
      {GRANTABLE.map((p) => (
        <label key={p} className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={value.includes(p)}
            onCheckedChange={(c) =>
              onChange(c ? [...value, p] : value.filter((x) => x !== p))
            }
          />
          {PERMISSIONS[p]}
        </label>
      ))}
    </fieldset>
  );
}

function CreateForm({ onLink }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(staffCreateSchema),
    defaultValues: {
      email: "",
      displayName: "",
      role: "SALES",
      permissions: ROLE_DEFAULTS.SALES,
    },
  });
  const role = watch("role");

  async function onSubmit(values) {
    try {
      const res = await createStaffAction(values);
      if (!res?.ok)
        return toast.error(
          res?.error ?? "Could not add the staff member. Try again.",
        );
      toast.success(
        res.data?.existingAccount
          ? "Added. This person already has an account, so they sign in with their existing password."
          : "Staff member added.",
      );
      onLink(res.data?.resetLink ?? null);
      reset();
      router.refresh();
    } catch {
      toast.error(
        "Could not add the staff member. Check your connection and try again.",
      );
    }
  }

  return (
    <Card className="h-fit lg:sticky lg:top-20">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className="text-base">Add staff</CardTitle>
          <CardDescription>
            No password is typed here. You get a one-time link for them to set
            their own.
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            {[
              ["displayName", "Name", "text"],
              ["email", "Email", "email"],
            ].map(([name, label, type]) => (
              <Controller
                key={name}
                name={name}
                control={control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`st-${name}`}>{label}</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id={`st-${name}`}
                      type={type}
                      autoComplete="off"
                      aria-invalid={fieldState.invalid}
                      disabled={isSubmitting}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            ))}
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="st-role">Role</FieldLabel>
                  <Select
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v);
                      setValue("permissions", ROLE_DEFAULTS[v]);
                    }}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="st-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_CHOICES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Controller
              name="permissions"
              control={control}
              render={({ field }) => (
                <PermissionPicker
                  value={field.value ?? ROLE_DEFAULTS[role]}
                  onChange={field.onChange}
                  disabled={isSubmitting}
                  defaults={ROLE_DEFAULTS[role]}
                />
              )}
            />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />} Add
              staff
            </Button>
          </FieldGroup>
        </CardContent>
      </form>
    </Card>
  );
}

function Member({ m, isMe, editable, onLink }) {
  const router = useRouter();
  const [role, setRole] = useState(m.role);
  const [perms, setPerms] = useState(m.permissions);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = m.role === "SUPER_ADMIN" || isMe || !editable;
  const changed = role !== m.role || !sameSet(perms, m.permissions);

  // try/finally: server action throw kare to bhi button "busy" mein atka nahi rehta.
  async function run(fn, input, ok) {
    setBusy(true);
    try {
      const res = await fn(input);
      if (!res?.ok)
        return toast.error(res?.error ?? "Something went wrong. Try again.");
      toast.success(ok);
      if (res.data?.resetLink) onLink(res.data.resetLink);
      router.refresh();
      return true;
    } catch {
      toast.error("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function toggleActive() {
    // Disable karne se banda foran login se bahar ho jata hai, is liye ek baar poochho.
    if (
      m.active &&
      !window.confirm(
        `Disable ${m.displayName || m.email}? They will lose access right away.`,
      )
    )
      return;
    run(
      setStaffActiveAction,
      { uid: m.uid, active: !m.active },
      m.active ? "Access disabled." : "Access enabled.",
    );
  }

  async function saveAccess() {
    if (
      await run(
        updateStaffAction,
        { uid: m.uid, role, permissions: perms },
        "Access updated.",
      )
    )
      setOpen(false);
  }

  return (
    <Card className={m.active ? "" : "opacity-80"}>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          {m.displayName || m.email}
          <span className="flex gap-2">
            <Badge variant="secondary">{ROLE_LABELS[m.role] ?? m.role}</Badge>
            <Badge variant={m.active ? "mint" : "outline"}>
              {m.active ? "Active" : "Disabled"}
            </Badge>
          </span>
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {m.email}
          {isMe && " · you"}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {locked ? (
          <p className="text-xs text-muted-foreground">
            {m.role === "SUPER_ADMIN"
              ? "Super admin access is managed only through the super-admin script."
              : isMe
                ? "You cannot change your own access."
                : ""}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
              >
                Edit access
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={toggleActive}
              >
                {busy && <Loader2 className="size-4 animate-spin" />}
                {m.active ? "Disable" : "Enable"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  run(staffResetLinkAction, { uid: m.uid }, "Link created.")
                }
              >
                New password link
              </Button>
            </div>
            {open && (
              <div className="space-y-3 border-t pt-3">
                <Select
                  value={role}
                  onValueChange={(v) => {
                    setRole(v);
                    setPerms(ROLE_DEFAULTS[v]);
                  }}
                  disabled={busy}
                >
                  <SelectTrigger aria-label="Role" className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_CHOICES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <PermissionPicker
                  value={perms}
                  onChange={setPerms}
                  disabled={busy}
                  defaults={ROLE_DEFAULTS[role]}
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy || !changed}
                    onClick={saveAccess}
                  >
                    {busy && <Loader2 className="size-4 animate-spin" />} Save
                    access
                  </Button>
                  {changed && (
                    <span className="text-xs text-muted-foreground">
                      Unsaved changes
                    </span>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function StaffClient({ staff, meUid, editable }) {
  const [link, setLink] = useState(null);
  const summary = useMemo(() => {
    const active = staff.filter((m) => m.active).length;
    return { active, disabled: staff.length - active };
  }, [staff]);
  return (
    <div className="space-y-4">
      <LinkNotice link={link} onClose={() => setLink(null)} />
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="min-w-0 space-y-3">
          {staff.length > 0 && (
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">
                {summary.active}
              </span>{" "}
              active
              {summary.disabled > 0 && (
                <>
                  ,{" "}
                  <span className="font-semibold text-foreground">
                    {summary.disabled}
                  </span>{" "}
                  disabled
                </>
              )}
            </p>
          )}
          <ul className="space-y-3">
            {staff.length === 0 && (
              <li className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                No staff yet.{" "}
                {editable
                  ? "Use the Add staff form to invite your first team member."
                  : ""}
              </li>
            )}
            {staff.map((m) => (
              <li key={m.uid}>
                <Member
                  m={m}
                  isMe={m.uid === meUid}
                  editable={editable}
                  onLink={setLink}
                />
              </li>
            ))}
          </ul>
        </div>
        {editable && <CreateForm onLink={setLink} />}
      </div>
    </div>
  );
}
