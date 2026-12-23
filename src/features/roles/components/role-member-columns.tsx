"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { Button } from "@/components/ui/button";

import { getUserStatusLabel } from "@/features/users/constants";
import { formatDateTime } from "@/lib/format-date";

import type { RoleMemberListRow } from "../types";

import type { PermissionCode } from "@/features/permissions/constants";

// 成员列表操作回调
export type RoleMemberColumnActions = {
  onRemove: (member: RoleMemberListRow) => void;
  // 判断当前用户是否拥有指定权限
  can: (code: PermissionCode) => boolean;
};

// 创建成员列表列定义
// TanStack Table v9 的第一个泛型参数是 features，
// 列定义无法预知表格启用了哪些 features，因此这里放宽为 any
export function createRoleMemberColumns(
  actions: RoleMemberColumnActions,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<any, RoleMemberListRow>[] {
  return [
    {
      accessorKey: "name",
      header: "姓名",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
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
    // 没有分配用户权限时，整个操作列都不显示
    ...(actions.can("role:assign_users")
      ? [
          {
            id: "actions",
            header: "操作",
            cell: ({ row }: { row: { original: RoleMemberListRow } }) => (
              <Button
                variant="ghost"
                size="sm"
                className="text-red-600"
                onClick={() => actions.onRemove(row.original)}
              >
                移除
              </Button>
            ),
          },
        ]
      : []),
  ];
}