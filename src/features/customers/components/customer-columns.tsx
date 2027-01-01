"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { SortableHeader } from "@/components/data-table/sortable-header";

import { formatDateTimeMinute } from "@/lib/format-date";

import { getCustomerSourceLabel, getCustomerStageLabel } from "../constants";

import type { CustomerListRow } from "../types";

// 创建客户列表列定义
export function createCustomerColumns(): // eslint-disable-next-line @typescript-eslint/no-explicit-any
ColumnDef<any, CustomerListRow>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => (
        <SortableHeader column={column} title="客户" />
      ),
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="font-medium">{row.original.name}</p>
          <p className="text-xs text-muted-foreground">
            {row.original.phone}
          </p>
        </div>
      ),
    },

    {
      accessorKey: "stage",
      header: "阶段",
      cell: ({ row }) => (
        <span className="text-sm">
          {getCustomerStageLabel(row.original.stage)}
        </span>
      ),
    },
    {
      accessorKey: "source",
      header: "客户来源",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {getCustomerSourceLabel(row.original.source)}
        </span>
      ),
    },

    {
      accessorKey: "ownerName",
      header: "客户负责人",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.ownerName || "未分配"}</span>
      ),
    },

    {
      accessorKey: "lastFollowAt",
      header: ({ column }) => (
        <SortableHeader column={column} title="最近跟进" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.lastFollowAt
            ? formatDateTimeMinute(row.original.lastFollowAt)
            : "暂无跟进"}
        </span>
      ),
    },
    {
      accessorKey: "nextFollowAt",
      header: ({ column }) => (
        <SortableHeader column={column} title="下次跟进" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.nextFollowAt
            ? formatDateTimeMinute(row.original.nextFollowAt)
            : "未安排"}
        </span>
      ),
    },
  ];
}
