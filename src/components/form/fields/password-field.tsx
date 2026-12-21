"use client";

import { useId, useState } from "react";

import {
  useFormContext,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";

import { FormFieldShell } from "../form-field";
import { useFormMode } from "../app-form";

type PasswordFieldProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  required?: boolean;
  description?: string;
  placeholder?: string;
  span?: 1 | 2;
  autoComplete?: string;
};

export function PasswordField<T extends FieldValues>({
  name,
  label,
  required,
  description,
  placeholder,
  span,
  autoComplete = "new-password",
}: PasswordFieldProps<T>) {
  const id = useId();

  // 是否明文显示密码
  const [visible, setVisible] = useState(false);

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

  const locked = mode === "read";

  return (
    <FormFieldShell
      id={id}
      label={label}
      required={required}
      description={description}
      error={error?.message}
      span={span}
    >
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          readOnly={locked}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={
            error ? `${id}-error` : undefined
          }
          className={
            locked ? "bg-muted pr-9" : "pr-9"
          }
          {...register(name)}
        />

        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "隐藏密码" : "显示密码"}
          className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
        >
          {visible ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </button>
      </div>
    </FormFieldShell>
  );
}
