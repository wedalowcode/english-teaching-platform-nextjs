"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useTableUrlState } from "./use-table-url-state";

type DataTableSearchProps = {
  value: string;
  placeholder: string;
};

// 通用关键字查询框，负责输入状态与 URL 查询参数同步
export function DataTableSearch({
  value,
  placeholder,
}: DataTableSearchProps) {
  const updateUrl = useTableUrlState();
  const [search, setSearch] = useState(value);
  const [lastValue, setLastValue] = useState(value);

  // URL 参数变化时同步输入框
  if (lastValue !== value) {
    setLastValue(value);
    setSearch(value);
  }

  function submit(q: string) {
    updateUrl({ q: q.trim() || null }, true);
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Input
        placeholder={placeholder}
        value={search}
        maxLength={100}
        className="sm:max-w-sm"
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            submit(search);
          }
        }}
      />

      <div className="flex items-center gap-2">
        <Button onClick={() => submit(search)}>查询</Button>

        <Button
          variant="outline"
          onClick={() => {
            setSearch("");
            submit("");
          }}
        >
          重置
        </Button>
      </div>
    </div>
  );
}
