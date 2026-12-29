"use client";

import { useId } from "react";
import { useFormContext, type FieldValues, type Path } from "react-hook-form";

import { useFormMode } from "../app-form";
import { FormFieldShell } from "../form-field";

type TextareaFieldProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
  span?: 1 | 2;
};

export function TextareaField<T extends FieldValues>({
  name,
  label,
  required,
  placeholder,
  maxLength,
  span,
}: TextareaFieldProps<T>) {
  const id = useId();
  const mode = useFormMode();
  const { register, getFieldState, formState } = useFormContext<T>();
  const { error } = getFieldState(name, formState);

  return (
    <FormFieldShell id={id} label={label} required={required} error={error?.message} span={span}>
      <textarea
        id={id}
        placeholder={placeholder}
        maxLength={maxLength}
        readOnly={mode === "read"}
        aria-invalid={!!error}
        className="min-h-24 w-full resize-y rounded-lg border border-input bg-background p-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        {...register(name)}
      />
    </FormFieldShell>
  );
}