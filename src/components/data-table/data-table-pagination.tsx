"use client";

import { useState } from "react";

import type {
  ReactTable,
  RowData,
} from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type DataTablePaginationProps<TData extends RowData> = {
  // TanStack Table v9 的第一个泛型参数是 features，
  // 通用分页组件无法预知调用方启用了哪些 features，因此这里放宽为 any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: ReactTable<any, TData>;

  // 符合条件的总记录数，传入后显示在页码信息后面
  totalRecords?: number;
};

export function DataTablePagination<TData extends RowData>({
  table,
  totalRecords,
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.state.pagination;

  const pageCount = Math.max(table.getPageCount(), 1);

  // 页码输入框内容，切换页面时与当前页码保持同步
  const [pageInput, setPageInput] = useState(String(pageIndex + 1));
  const [syncedPageIndex, setSyncedPageIndex] = useState(pageIndex);

  if (syncedPageIndex !== pageIndex) {
    setSyncedPageIndex(pageIndex);
    setPageInput(String(pageIndex + 1));
  }

  function jumpToPage() {
    const target = Number(pageInput);

    if (
      !Number.isInteger(target) ||
      target < 1 ||
      target > pageCount
    ) {
      setPageInput(String(pageIndex + 1));
      return;
    }

    if (target !== pageIndex + 1) {
      table.setPageIndex(target - 1);
    }
  }

  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-muted-foreground">
        当前第 {pageIndex + 1} 页，共 {pageCount} 页
        {typeof totalRecords === "number" &&
          `（共 ${totalRecords} 条记录）`}
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          每页
        </span>

        <select
          className="h-8 rounded-md border bg-background px-2 text-sm"
          value={pageSize}
          onChange={(event) => {
            table.setPageSize(Number(event.target.value));
          }}
        >
          {[10, 20, 50].map((size) => (
            <option key={size} value={size}>
              {size} 条
            </option>
          ))}
        </select>

        <Button
          variant="outline"
          size="sm"
          disabled={!table.getCanPreviousPage()}
          onClick={() => table.firstPage()}
        >
          首页
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={!table.getCanPreviousPage()}
          onClick={() => table.previousPage()}
        >
          上一页
        </Button>

        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <span>第</span>

          <Input
            type="text"
            inputMode="numeric"
            aria-label="跳转页码"
            className="h-8 w-12 px-2 text-center"
            value={pageInput}
            onChange={(event) => {
              setPageInput(event.target.value.replace(/\D/g, ""));
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                jumpToPage();
              }
            }}
            onBlur={jumpToPage}
          />

          <span>/ {pageCount} 页</span>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={!table.getCanNextPage()}
          onClick={() => table.nextPage()}
        >
          下一页
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={!table.getCanNextPage()}
          onClick={() => table.lastPage()}
        >
          尾页
        </Button>
      </div>
    </div>
  );
}