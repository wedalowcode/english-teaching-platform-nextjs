"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { Badge } from "@/components/ui/badge";

import { formatDateTime } from "@/lib/format-date";

import {
  AUDIT_ACTION_LABELS,
  AUDIT_OUTCOME_LABELS,
} from "../constants";

import type { AuditLogListRow } from "../types";

// 审计日志列表列定义
// TanStack Table v9 的第一个泛型参数是 features，
// 列定义无法预知表格启用了哪些 features，因此这里放宽为 any
export function createAuditLogColumns():
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ColumnDef<any, AuditLogListRow>[] {
  return [
    {
      accessorKey: "actorName",

      header: "操作人",

      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="font-medium">
            {row.original.actorName}
          </div>

          <div className="text-xs text-muted-foreground">
            {row.original.actorEmail}
          </div>
        </div>
      ),
    },

    {
      accessorKey: "action",

      header: "操作类型",

      cell: ({ row }) =>
        AUDIT_ACTION_LABELS[row.original.action] ??
        row.original.action,
    },

    {
      accessorKey: "targetLabel",

      header: "操作对象",

      cell: ({ row }) => (
        <div className="space-y-1">
          <div>
            {row.original.targetLabel ||
              `${row.original.targetType}:${row.original.targetId}`}
          </div>

          <div className="text-xs text-muted-foreground">
            {row.original.targetType}
          </div>
        </div>
      ),
    },

    {
      accessorKey: "outcome",

      header: "操作结果",

      cell: ({ row }) => {
        const outcome = row.original.outcome;

        const variant =
          outcome === "success"
            ? "secondary"
            : outcome === "denied"
              ? "destructive"
              : "outline";

        return (
          <Badge variant={variant}>
            {AUDIT_OUTCOME_LABELS[outcome] ?? outcome}
          </Badge>
        );
      },
    },

    {
      accessorKey: "ip",

      header: "IP 地址",

      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.ip || "-"}
        </span>
      ),
    },

    {
      accessorKey: "createdAt",

      header: "操作时间",

      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },
  ];
}