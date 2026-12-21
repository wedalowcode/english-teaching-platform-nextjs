"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { UserListRow } from "../service";

// 可排序的表头
function SortableHeader({
  column,
  title,
}: {
  column: {
    getIsSorted: () => false | "asc" | "desc";
    getToggleSortingHandler: () =>
      | ((event: unknown) => void)
      | undefined;
  };
  title: string;
}) {
  const sorted = column.getIsSorted();

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3"
      onClick={column.getToggleSortingHandler()}
    >
      {title}

      {sorted === "asc" ? (
        <ArrowUp className="ml-2 size-4" />
      ) : sorted === "desc" ? (
        <ArrowDown className="ml-2 size-4" />
      ) : (
        <ArrowUpDown className="ml-2 size-4 opacity-50" />
      )}
    </Button>
  );
}

// 用户列表列定义
// TanStack Table v9 的第一个泛型参数是 features，
// 列定义无法预知表格启用了哪些 features，因此这里放宽为 any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const userColumns: ColumnDef<any, UserListRow>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => (
      <SortableHeader column={column} title="姓名" />
    ),
    cell: ({ row }) => (
      <span className="font-medium">
        {row.original.name}
      </span>
    ),
  },

  {
    accessorKey: "email",
    header: ({ column }) => (
      <SortableHeader column={column} title="邮箱" />
    ),
  },

  {
    accessorKey: "phone",
    header: "手机号",
    cell: ({ row }) => (
      <span>
        {row.original.phone || "-"}
      </span>
    ),
  },

  {
    accessorKey: "status",
    header: "账号状态",
    cell: ({ row }) => {
      const status = row.original.status;

      const label =
        status === "active"
          ? "正常"
          : status || "未设置";

      return (
        <span
          className={
            status === "active"
              ? "text-sm text-green-600"
              : "text-sm text-muted-foreground"
          }
        >
          {label}
        </span>
      );
    },
  },

  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <SortableHeader column={column} title="创建时间" />
    ),
    cell: ({ row }) => {
      const date = new Date(row.original.createdAt);

      return (
        <span className="text-sm text-muted-foreground">
          {date.toLocaleString("zh-CN")}
        </span>
      );
    },
  },
];