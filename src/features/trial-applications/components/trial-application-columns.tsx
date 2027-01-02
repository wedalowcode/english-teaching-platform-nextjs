"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { SortableHeader } from "@/components/data-table/sortable-header";

import { formatDateTimeMinute } from "@/lib/format-date";

import {
  getTrialApplicationStatusLabel,
} from "../constants";

import type { TrialApplicationListRow } from "../types";

// 创建试听申请列表列定义
export function createTrialApplicationColumns(): // eslint-disable-next-line @typescript-eslint/no-explicit-any
ColumnDef<any, TrialApplicationListRow>[] {
  return [
    {
      accessorKey: "studentName",
      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="学生姓名"
        />
      ),
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="font-medium">
            {row.original.studentName}
          </p>
          <p className="text-xs text-muted-foreground">
            {row.original.studentGrade}
          </p>
        </div>
      ),
    },

    {
      accessorKey: "customerName",
      header: "客户",
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="text-sm">
            {row.original.customerName}
          </p>
          <p className="text-xs text-muted-foreground">
            {row.original.customerPhone}
          </p>
        </div>
      ),
    },

    {
      accessorKey: "preferredTime",
      header: "期望试听时间",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.preferredTime || "-"}
        </span>
      ),
    },

    {
      accessorKey: "status",
      header: "申请状态",
      cell: ({ row }) => {
        const status = row.original.status;

        return (
          <span
            className={
              status === "pending"
                ? "text-sm text-amber-600"
                : status === "scheduled"
                  ? "text-sm text-green-600"
                  : "text-sm text-muted-foreground"
            }
          >
            {getTrialApplicationStatusLabel(status)}
          </span>
        );
      },
    },

    {
      accessorKey: "createdByName",
      header: "申请人",
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.createdByName}
        </span>
      ),
    },

    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="申请时间"
        />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDateTimeMinute(row.original.createdAt)}
        </span>
      ),
    },
  ];
}