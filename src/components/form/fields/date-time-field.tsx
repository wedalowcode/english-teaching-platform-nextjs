"use client";

import { useId } from "react";
import { CalendarIcon } from "lucide-react";
import { Controller, useFormContext, type FieldValues, type Path } from "react-hook-form";
import { zhCN } from "react-day-picker/locale";

import { Button, buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { useFormMode } from "../app-form";
import { FormFieldShell } from "../form-field";

type DateTimeFieldProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  required?: boolean;
  span?: 1 | 2;
};

const pad = (n: number) => String(n).padStart(2, "0");

// 与 datetime-local 的值格式一致：2026-12-29T09:00
const toValue = (date: Date, time: string) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${time}`;

export function DateTimeField<T extends FieldValues>({
  name,
  label,
  required,
  span,
}: DateTimeFieldProps<T>) {
  const id = useId();
  const mode = useFormMode();
  const { control } = useFormContext<T>();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const value: string = field.value ?? "";
        const date = value ? new Date(value) : undefined;
        const time = value.slice(11, 16) || "09:00";

        return (
          <FormFieldShell
            id={id}
            label={label}
            required={required}
            error={fieldState.error?.message}
            span={span}
          >
            <Popover modal>
              <PopoverTrigger
                id={id}
                ref={field.ref}
                type="button"
                disabled={mode === "read"}
                onBlur={field.onBlur}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "w-full justify-between font-normal",
                  !value && "text-muted-foreground",
                )}
              >
                {value ? value.replace("T", " ") : "请选择时间"}
                <CalendarIcon className="size-4 opacity-50" />
              </PopoverTrigger>

              <PopoverContent align="end" className="w-auto p-2">
                <Calendar
                  mode="single"
                  locale={zhCN}
                  selected={date}
                  defaultMonth={date}
                  disabled={{ before: new Date() }}
                  onSelect={(next) => field.onChange(next ? toValue(next, time) : "")}
                />

                <div className="flex items-center gap-2 border-t pt-2">
                  <Input
                    type="time"
                    aria-label="时间"
                    value={time}
                    disabled={!date}
                    onChange={(event) => {
                      if (date && event.target.value) {
                        field.onChange(toValue(date, event.target.value));
                      }
                    }}
                  />
                  <Button type="button" variant="ghost" size="sm" onClick={() => field.onChange("")}>
                    清除
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </FormFieldShell>
        );
      }}
    />
  );
}
