"use client";

import { useEffect, useId, useState } from "react";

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

import { FormFieldShell } from "@/components/form/form-field";

import { cn } from "@/lib/utils";

import { searchCustomerOwnersAction } from "../actions";

import type { CustomerOwnerOption } from "../types";

type CustomerOwnerFieldProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  currentUser: CustomerOwnerOption;
};

export function CustomerOwnerField<T extends FieldValues>({
  name,
  label,
  currentUser,
}: CustomerOwnerFieldProps<T>) {
  const id = useId();
  const { control } = useFormContext<T>();

  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [users, setUsers] = useState<CustomerOwnerOption[]>([]);
  const [selectedUser, setSelectedUser] =
    useState<CustomerOwnerOption>(currentUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 下拉框打开时加载候选人，输入关键字时防抖搜索
  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const q = keyword.trim();

    const timer = setTimeout(
      async () => {
        try {
          const result = await searchCustomerOwnersAction({ q });

          if (cancelled) return;

          if (!result.success) {
            setUsers([]);
            setError(result.message);
            return;
          }

          setUsers(result.data ?? []);
        } catch {
          if (!cancelled) {
            setUsers([]);
            setError("搜索负责人失败，请稍后重试");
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

  // 发起新一轮搜索前，清空上一次的结果
  function resetResult() {
    setUsers([]);
    setError("");
    setLoading(true);
  }

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        // 展示的用户必须与表单当前值一致
        const displayUser =
          selectedUser.id === field.value
            ? selectedUser
            : currentUser.id === field.value
              ? currentUser
              : null;

        function handleOpenChange(nextOpen: boolean) {
          setOpen(nextOpen);

          if (nextOpen) {
            setKeyword("");
            resetResult();
          } else {
            field.onBlur();
          }
        }

        function selectUser(user: CustomerOwnerOption) {
          setSelectedUser(user);
          field.onChange(user.id);
          handleOpenChange(false);
        }

        return (
          <FormFieldShell
            id={id}
            label={label}
            required
            error={fieldState.error?.message}
          >
            {/* modal 用于保证在 Dialog 中可以正常聚焦和滚动 */}
            <Popover modal open={open} onOpenChange={handleOpenChange}>
              <PopoverTrigger
                id={id}
                ref={field.ref}
                type="button"
                aria-invalid={fieldState.invalid}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "w-full justify-between font-normal",
                )}
              >
                {displayUser ? (
                  <span className="truncate">
                    {displayUser.name}
                    {displayUser.phone && (
                      <span className="ml-2 text-muted-foreground">
                        {displayUser.phone}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    请选择负责人
                  </span>
                )}

                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
              </PopoverTrigger>

              <PopoverContent
                align="start"
                className="p-0"
                style={{
                  // 下拉面板与触发按钮同宽（兼容 Radix 和 Base UI）
                  width:
                    "var(--radix-popover-trigger-width, var(--anchor-width))",
                }}
              >
                {/* 搜索由服务端完成，关闭 Command 的本地过滤 */}
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="输入姓名或手机号搜索"
                    maxLength={50}
                    value={keyword}
                    onValueChange={(value) => {
                      setKeyword(value);
                      resetResult();
                    }}
                  />

                  <CommandList>
                    {loading ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        正在搜索...
                      </p>
                    ) : error ? (
                      <p
                        role="alert"
                        className="py-6 text-center text-sm text-destructive"
                      >
                        {error}
                      </p>
                    ) : users.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        没有找到匹配的用户
                      </p>
                    ) : (
                      users.map((user) => (
                        <CommandItem
                          key={user.id}
                          value={user.id}
                          onSelect={() => selectUser(user)}
                        >
                          <Check
                            className={cn(
                              "size-4",
                              field.value === user.id
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                          <span className="truncate">{user.name}</span>
                          <span className="ml-auto text-muted-foreground">
                            {user.phone || "未填写手机号"}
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
