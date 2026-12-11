"use client";

import { useEffect, useState } from "react";
import { Controller } from "react-hook-form";
import {
  Field,
  FieldDescription,
  FieldError,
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
import { Textarea } from "@/components/ui/textarea";

const numOrEmpty = (v) =>
  v === null || v === undefined || Number.isNaN(v) ? "" : String(v);
const toNumber = (t) =>
  t === "" || t === "-" || t === "." || t === "-." ? Number.NaN : Number(t);

// Number input jo user ka likha hua text yaad rakhta hai.
// Pehle "12." likhte hi value 12 ban kar dot ud jata tha, to decimal (jaise 1499.50) likhna mushkil tha.
// Form ko abhi bhi number (ya khali par NaN) milta hai, bilkul pehle jaisa.
function NumericInput({ value, onChange, onBlur, ...props }) {
  const [text, setText] = useState(numOrEmpty(value));

  // reset() jaise bahar ke badlav se text sync karo (apni typing ko mat chhedo).
  useEffect(() => {
    const parsed = toNumber(text);
    const same =
      (Number.isNaN(parsed) &&
        (value === undefined || value === null || Number.isNaN(value))) ||
      parsed === value;
    if (!same) setText(numOrEmpty(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onChange={(e) => {
        const t = e.target.value.trim();
        if (!/^-?\d*\.?\d*$/.test(t)) return; // sirf digits, ek dot, shuru mein minus
        setText(t);
        onChange(toNumber(t));
      }}
      onBlur={onBlur}
      {...props}
    />
  );
}

// Admin forms ke liye chhote RHF + shadcn Field wrappers.
export function TextField({
  control,
  name,
  label,
  id,
  numeric = false,
  multiline = false,
  description,
  ...props
}) {
  const inputId = id ?? `f-${name.replace(/\./g, "-")}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
          {multiline ? (
            <Textarea
              {...field}
              value={field.value ?? ""}
              id={inputId}
              rows={3}
              aria-invalid={fieldState.invalid}
              {...props}
            />
          ) : numeric ? (
            <NumericInput
              id={inputId}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid}
              {...props}
            />
          ) : (
            <Input
              {...field}
              value={field.value ?? ""}
              id={inputId}
              aria-invalid={fieldState.invalid}
              {...props}
            />
          )}
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function SelectField({
  control,
  name,
  label,
  options,
  placeholder = "Select...",
  id,
  description,
  ...props
}) {
  const selectId = id ?? `f-${name.replace(/\./g, "-")}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={selectId}>{label}</FieldLabel>
          <Select
            value={field.value ?? ""}
            onValueChange={field.onChange}
            onOpenChange={(open) => {
              if (!open) field.onBlur(); // dropdown band hote hi "touched" mark ho
            }}
            {...props}
          >
            <SelectTrigger
              id={selectId}
              className="w-full"
              aria-invalid={fieldState.invalid}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.length === 0 && (
                <p className="px-2 py-1.5 text-sm text-muted-foreground">
                  No options available.
                </p>
              )}
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}
