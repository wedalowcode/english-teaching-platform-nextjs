"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useTableUrlState } from "./use-table-url-state";

type DataTableSearchProps = {
  value: string;
  placeholder: string;
  children?: ReactNode; // 额外的筛选条件
  actions?: ReactNode; // 右侧按钮
  resetKeys?: string[]; // 重置时一并清除的 URL 参数
};

// 通用关键字查询框，负责输入状态、筛选插槽与 URL 查询参数同步
export function DataTableSearch({
  value,
  placeholder,
  children,
  actions,
  resetKeys = [],
}: DataTableSearchProps) {
  const updateUrl = useTableUrlState();
  const [search, setSearch] = useState(value);
  const [lastValue, setLastValue] = useState(value);

  // URL 参数变化时同步输入框
  if (lastValue !== value) {
    setLastValue(value);
    setSearch(value);
  }

  function submit() {
    updateUrl({ q: search.trim() || null }, true);
  }

  function reset() {
    setSearch("");
    updateUrl(
      Object.fromEntries(["q", ...resetKeys].map((key) => [key, null])),
      true,
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        placeholder={placeholder}
        value={search}
        maxLength={100}
        className="w-full sm:w-64"
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") submit();
        }}
      />

      {children}

      <Button onClick={submit}>查询</Button>
      <Button variant="outline" onClick={reset}>
        重置
      </Button>

      {actions && <div className="ml-auto">{actions}</div>}
    </div>
  );
}
