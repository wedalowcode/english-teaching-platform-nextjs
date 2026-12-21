import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "cn";

type FormFieldShellProps = {
  id: string;
  label: string;
  required?: boolean;
  description?: string;
  error?: string;
  span?: 1 | 2;
  children: ReactNode;
};

export function FormFieldShell({
  id,
  label,
  required,
  description,
  error,
  span = 1,
  children,
}: FormFieldShellProps) {
  return (
    <div
      className={cn(
        "space-y-2",
        span === 2 && "sm:col-span-2"
      )}
    >
      <Label htmlFor={id}>
        {label}

        {required && (
          <span className="ml-0.5 text-destructive">
            *
          </span>
        )}
      </Label>

      {children}

      {error ? (
        <p
          id={`${id}-error`}
          className="text-sm text-destructive"
        >
          {error}
        </p>
      ) : (
        description && (
          <p className="text-xs text-muted-foreground">
            {description}
          </p>
        )
      )}
    </div>
  );
}