"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Check, ChevronsUpDown } from "lucide-react";

import {
  Controller,
  useFormContext,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { buttonVariants } from "@/components/ui/button";
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { useFormMode } from "@/components/form/app-form";
import { FormFieldShell } from "@/components/form/form-field";
import type { ActionResult } from "@/components/form/types";

import { cn } from "@/lib/utils";

// 远程搜索选择器的候选项
export type RemoteSelectOption = {
  id: string;
  name: string;
  phone: string | null;
};

type RemoteSelectFieldProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;

  // 由业务模块决定搜索来源、数据范围和权限
  onSearch: (
    keyword: string,
  ) => Promise<ActionResult<RemoteSelectOption[]>>;

  // 表单初始值对应的选项，用于回显
  initialOption?: RemoteSelectOption | null;

  placeholder?: string;
  searchPlaceholder?: string;
  required?: boolean;
  description?: string;
  span?: 1 | 2;
};

export function RemoteSelectField<T extends FieldValues>({
  name,
  label,
  onSearch,
  initialOption,
  placeholder = "请选择",
  searchPlaceholder = "输入姓名或手机号搜索",
  required,
  description,
  span,
}: RemoteSelectFieldProps<T>) {
  const id = useId();
  const mode = useFormMode();
  const { control } = useFormContext<T>();

  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [options, setOptions] = useState<RemoteSelectOption[]>([]);
  const [selectedOption, setSelectedOption] =
    useState<RemoteSelectOption | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // onSearch 通常是内联函数，用 ref 保存，
  // 避免每次渲染都重新触发搜索
  const searchRef = useRef(onSearch);

  useEffect(() => {
    searchRef.current = onSearch;
  });

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const q = keyword.trim();

    const timer = setTimeout(
      async () => {
        try {
          const result = await searchRef.current(q);

          if (cancelled) return;

          if (!result.success) {
            setError(result.message);
            return;
          }

          setOptions(result.data ?? []);
        } catch {
          if (!cancelled) {
            setError("搜索失败，请稍后重试");
          }
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      },
      q ? 300 : 0,
    );

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, keyword]);

  function resetResult() {
    setOptions([]);
    setError("");
    setLoading(true);
  }

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const locked = mode === "read";

        // 展示的选项必须与表单当前值一致
        const displayOption =
          [selectedOption, initialOption].find(
            (option) => option?.id === field.value,
          ) ?? null;

        function handleOpenChange(nextOpen: boolean) {
          setOpen(nextOpen);

          if (nextOpen) {
            setKeyword("");
            resetResult();
          } else {
            field.onBlur();
          }
        }

        function selectOption(option: RemoteSelectOption) {
          setSelectedOption(option);
          field.onChange(option.id);
          handleOpenChange(false);
        }

        return (
          <FormFieldShell
            id={id}
            label={label}
            required={required}
            description={description}
            error={fieldState.error?.message}
            span={span}
          >
            <Popover
              modal
              open={open}
              onOpenChange={handleOpenChange}
            >
              <PopoverTrigger
                id={id}
                ref={field.ref}
                type="button"
                disabled={locked}
                aria-invalid={fieldState.invalid}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "w-full justify-between font-normal",
                )}
              >
                {displayOption ? (
                  <span className="truncate">
                    {displayOption.name}

                    {displayOption.phone && (
                      <span className="ml-2 text-muted-foreground">
                        {displayOption.phone}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    {placeholder}
                  </span>
                )}

                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
              </PopoverTrigger>

              <PopoverContent
                align="start"
                className="p-0"
                style={{
                  width:
                    "var(--radix-popover-trigger-width, var(--anchor-width))",
                }}
              >
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder={searchPlaceholder}
                    maxLength={50}
                    value={keyword}
                    onValueChange={(value) => {
                      setKeyword(value);
                      resetResult();
                    }}
                  />

                  <CommandList>
                    {loading || error || options.length === 0 ? (
                      <p
                        className={cn(
                          "py-6 text-center text-sm text-muted-foreground",
                          error && "text-destructive",
                        )}
                      >
                        {loading
                          ? "正在搜索..."
                          : error || "没有匹配结果"}
                      </p>
                    ) : (
                      options.map((option) => (
                        <CommandItem
                          key={option.id}
                          value={option.id}
                          onSelect={() => selectOption(option)}
                        >
                          <Check
                            className={cn(
                              "size-4",
                              field.value !== option.id &&
                                "opacity-0",
                            )}
                          />

                          <span className="truncate">
                            {option.name}
                          </span>

                          <span className="ml-auto text-muted-foreground">
                            {option.phone || "未填写手机号"}
                          </span>
                        </CommandItem>
                      ))
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </FormFieldShell>
        );
      }}
    />
  );
}
