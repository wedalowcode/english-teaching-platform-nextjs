"use client";

import { Fragment, useState, type ReactNode } from "react";

import {
  flexRender,
  type RowData,
  type Table as TanStackTable,
} from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import {
  RowActions,
  type RowAction,
  type ToolbarAction,
} from "./actions-column";

// 固定在右侧的操作列，背景必须不透明，否则会透出下面的内容
const stickyActions =
  "sticky right-0 z-10 bg-card shadow-[-4px_0_6px_-4px_rgb(0_0_0/0.15)]";

type DataTableProps<TData extends RowData> = {
  // TanStack Table v9 的第一个泛型参数是 features，
  // 通用表格组件无法预知调用方启用了哪些 features，因此这里放宽为 any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: TanStackTable<any, TData>;

  // 表格上方的全局按钮（如新增）
  toolbarActions?: ToolbarAction<TData>[];

  // 每行的操作按钮
  rowActions?: RowAction<TData>[];

  // 表格上方的自定义工具栏，仅用于兼容旧页面
  toolbar?: ReactNode;

  // 没有数据时显示的提示
  emptyMessage?: string;
};

export function DataTable<TData extends RowData>({
  table,
  toolbarActions = [],
  rowActions = [],
  toolbar,
  emptyMessage = "暂无数据",
}: DataTableProps<TData>) {
  // 当前打开的弹窗：记录由哪个按钮打开、针对哪一行
  const [active, setActive] = useState<{
    index: number;
    row: TData | null;
    rowId: string | null;
  } | null>(null);
  const [open, setOpen] = useState(false);

  function show(
    index: number,
    row: TData | null,
    rowId: string | null,
  ) {
    setActive({ index, row, rowId });
    setOpen(true);
  }

  const rows = table.getRowModel().rows;
  const globals = toolbarActions.filter((action) => !action.hidden);
  const hasRowActions = rowActions.some((action) => !action.hidden);

  const dialog = active
    ? (active.rowId === null ? toolbarActions : rowActions)[active.index]
        ?.dialog
    : undefined;

  // 列表刷新后，弹窗拿到最新的行数据
  const activeRow = active?.rowId
    ? (rows.find((row) => row.id === active.rowId)?.original ??
      active.row)
    : null;

  return (
    <div className="space-y-3">
      {toolbar}

      {globals.length > 0 && (
        <div className="flex justify-end gap-2">
          {globals.map((action) => (
            <Button
              key={action.label}
              disabled={action.disabled}
              onClick={() =>
                action.dialog
                  ? show(toolbarActions.indexOf(action), null, null)
                  : action.onClick?.()
              }
            >
              <action.icon />
              {action.label}
            </Button>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      header.column.id === "actions" && stickyActions,
                    )}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}

                {hasRowActions && (
                  <TableHead className={stickyActions}>操作</TableHead>
                )}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {rows.length > 0 ? (
              rows.map((row) => (
                <TableRow key={row.id} className="group">
                  {/* v9 中 getVisibleCells / getIsSelected 属于可选特性 API，
                      这里只用核心的 getAllCells，保证任何特性组合都能正常渲染 */}
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        cell.column.id === "actions" &&
                          cn(stickyActions, "group-hover:bg-muted"),
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}

                  {hasRowActions && (
                    <TableCell
                      className={cn(
                        stickyActions,
                        "group-hover:bg-muted",
                      )}
                    >
                      <RowActions
                        row={row.original}
                        actions={rowActions}
                        onSelect={(action) =>
                          action.dialog
                            ? show(
                                rowActions.indexOf(action),
                                row.original,
                                row.id,
                              )
                            : action.onClick?.(row.original)
                        }
                      />
                    </TableCell>
                  )}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={
                    table.getAllLeafColumns().length +
                    (hasRowActions ? 1 : 0)
                  }
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {active && dialog && (
        <Fragment key={`${active.index}:${active.rowId}`}>
          {dialog({ row: activeRow, open, onOpenChange: setOpen })}
        </Fragment>
      )}
    </div>
  );
}
