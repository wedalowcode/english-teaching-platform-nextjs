"use client";

import { useId } from "react";

import {
  Controller,
  useFormContext,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { FormFieldShell } from "../form-field";
import { useFormMode } from "../app-form";

type SelectOption = {
  label: string;
  value: string;
};

type SelectFieldProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  options: SelectOption[];
  required?: boolean;
  description?: string;
  span?: 1 | 2;
};

export function SelectField<T extends FieldValues>({
  name,
  label,
  options,
  required,
  description,
  span,
}: SelectFieldProps<T>) {
  const id = useId();

  const mode = useFormMode();

  const { control } = useFormContext<T>();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const locked = mode === "read";

        return (
          <FormFieldShell
            id={id}
            label={label}
            required={required}
            description={description}
            error={fieldState.error?.message}
            span={span}
          >
            <select
              id={id}
              ref={field.ref}
              name={field.name}
              value={field.value ?? ""}
              onBlur={field.onBlur}
              onChange={field.onChange}
              disabled={locked}
              aria-invalid={!!fieldState.error}
              className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
            >
              <option value="" disabled>
                请选择
              </option>

              {options.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </FormFieldShell>
        );
      }}
    />
  );
}