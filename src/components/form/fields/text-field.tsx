"use client";

import { useId } from "react";

import {
  useFormContext,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { Input } from "@/components/ui/input";

import { FormFieldShell } from "../form-field";
import { useFormMode } from "../app-form";

type TextFieldProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  type?: "text" | "email" | "tel";
  required?: boolean;
  description?: string;
  placeholder?: string;
  span?: 1 | 2;
  autoComplete?: string;
  readOnlyInEdit?: boolean;
};

export function TextField<T extends FieldValues>({
  name,
  label,
  type = "text",
  required,
  description,
  placeholder,
  span,
  autoComplete,
  readOnlyInEdit,
}: TextFieldProps<T>) {
  const id = useId();

  const mode = useFormMode();

  const {
    register,
    getFieldState,
    formState,
  } = useFormContext<T>();

  const { error } = getFieldState(
    name,
    formState
  );

  const locked =
    mode === "read" ||
    (mode === "edit" && readOnlyInEdit);

  return (
    <FormFieldShell
      id={id}
      label={label}
      required={required}
      description={description}
      error={error?.message}
      span={span}
    >
      <Input
        id={id}
        type={type}
        placeholder={placeholder}
        readOnly={locked}
        autoComplete={autoComplete}
        aria-invalid={!!error}
        aria-describedby={
          error ? `${id}-error` : undefined
        }
        className={
          locked ? "bg-muted" : undefined
        }
        {...register(name)}
      />
    </FormFieldShell>
  );
}