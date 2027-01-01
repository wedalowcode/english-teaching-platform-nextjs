"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { SortableHeader } from "@/components/data-table/sortable-header";

import { formatDateTime } from "@/lib/format-date";

import { getCoachStatusLabel } from "../constants";

import type { CoachListRow } from "../types";

// 创建教练列表列定义
// TanStack Table v9 的第一个泛型参数是 features，
// 列定义无法预知表格启用了哪些 features，因此这里放宽为 any
export function createCoachColumns(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<any, CoachListRow>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="教练姓名"
        />
      ),
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.name}
        </span>
      ),
    },

    {
      accessorKey: "phone",
      header: "联系电话",
    },

    {
      accessorKey: "school",
      header: "所在学校",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.school || "-"}
        </span>
      ),
    },

    {
      accessorKey: "status",
      header: "教练状态",
      cell: ({ row }) => {
        const status = row.original.status;

        return (
          <span
            className={
              status === "active"
                ? "text-sm text-green-600"
                : "text-sm text-muted-foreground"
            }
          >
            {getCoachStatusLabel(status)}
          </span>
        );
      },
    },

    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="创建时间"
        />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },
  ];
}
