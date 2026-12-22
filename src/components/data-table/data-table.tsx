"use client";

import type { ReactNode } from "react";

import {
  flexRender,
  type RowData,
  type Table as TanStackTable,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type DataTableProps<TData extends RowData> = {
  // TanStack Table v9 的第一个泛型参数是 features，
  // 通用表格组件无法预知调用方启用了哪些 features，因此这里放宽为 any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: TanStackTable<any, TData>;

  // 表格上方的工具栏（搜索、筛选、新增按钮等）
  toolbar?: ReactNode;

  // 没有数据时显示的提示
  emptyMessage?: string;
};

export function DataTable<TData extends RowData>({
  table,
  toolbar,
  emptyMessage = "暂无数据",
}: DataTableProps<TData>) {
  return (
    <div className="space-y-3">
      {toolbar}

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {/* v9 中 getVisibleCells / getIsSelected 属于可选特性 API，
                      这里只用核心的 getAllCells，保证任何特性组合都能正常渲染 */}
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={table.getAllLeafColumns().length}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
