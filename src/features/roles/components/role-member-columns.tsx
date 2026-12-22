"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { getUserStatusLabel } from "@/features/users/constants";
import { formatDateTime } from "@/lib/format-date";

import type { RoleMemberListRow } from "../types";

// 成员列表列定义
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const roleMemberColumns: ColumnDef<any, RoleMemberListRow>[] = [
  {
    accessorKey: "name",
    header: "姓名",
    cell: ({ row }) => (
      <span className="font-medium">
        {row.original.name}
      </span>
    ),
  },
  {
    accessorKey: "email",
    header: "邮箱",
  },
  {
    accessorKey: "phone",
    header: "手机号",
    cell: ({ row }) => row.original.phone || "-",
  },
  {
    accessorKey: "status",
    header: "账号状态",
    cell: ({ row }) => {
      const status = row.original.status;

      return (
        <span
          className={
            status === "active"
              ? "text-sm text-green-600"
              : "text-sm text-red-600"
          }
        >
          {getUserStatusLabel(status)}
        </span>
      );
    },
  },
  {
    accessorKey: "assignedAt",
    header: "分配时间",
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {formatDateTime(row.original.assignedAt)}
      </span>
    ),
  },
];