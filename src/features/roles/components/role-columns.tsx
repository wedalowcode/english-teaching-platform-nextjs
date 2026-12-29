"use client";

import type { ColumnDef } from "@tanstack/react-table";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  Pencil,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";

import { createActionsColumn } from "@/components/data-table/actions-column";
import { Button } from "@/components/ui/button";

import { formatDateTime } from "@/lib/format-date";

import { getRoleTypeLabel } from "../constants";

import type { RoleListRow } from "../types";

import type { PermissionCode } from "@/features/permissions/constants";

// 操作列用到的回调
export type RoleColumnActions = {
  onView: (role: RoleListRow) => void;
  onEdit: (role: RoleListRow) => void;
  onDelete: (role: RoleListRow) => void;
  onAssignUsers: (role: RoleListRow) => void;
  onAssignPermissions: (role: RoleListRow) => void;
  // 判断当前用户是否拥有指定权限
  can: (code: PermissionCode) => boolean;
};

// 可排序的表头
function SortableHeader({
  column,
  title,
}: {
  column: {
    getIsSorted: () => false | "asc" | "desc";
    getToggleSortingHandler: () => ((event: unknown) => void) | undefined;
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

// 创建角色列表列定义
// TanStack Table v9 的第一个泛型参数是 features，
// 列定义无法预知表格启用了哪些 features，因此这里放宽为 any
export function createRoleColumns(
  actions: RoleColumnActions,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<any, RoleListRow>[] {
  return [
    {
      accessorKey: "name",

      header: ({ column }) => (
        <SortableHeader column={column} title="角色名称" />
      ),

      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
      ),
    },

    {
      accessorKey: "code",

      header: ({ column }) => (
        <SortableHeader column={column} title="角色编码" />
      ),

      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.code}</span>
      ),
    },

    {
      accessorKey: "description",

      header: "角色描述",

      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.description || "未设置"}
        </span>
      ),
    },

    {
      accessorKey: "isSystem",
      header: "角色类型",
      cell: ({ row }) => getRoleTypeLabel(row.original.isSystem),
    },

    {
      accessorKey: "createdAt",

      header: ({ column }) => (
        <SortableHeader column={column} title="创建时间" />
      ),

      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },

    createActionsColumn<RoleListRow>([
      {
        label: "查看",
        icon: Eye,
        onClick: actions.onView,
        hidden: !actions.can("role:read"),
      },
      {
        label: "修改",
        icon: Pencil,
        onClick: actions.onEdit,
        hidden: !actions.can("role:update"),
        disabled: (role) => role.isSystem,
      },
      {
        label: "分配用户",
        icon: Users,
        onClick: actions.onAssignUsers,
        hidden: !actions.can("role:assign_users"),
        more: true,
      },
      {
        label: "分配权限",
        icon: ShieldCheck,
        onClick: actions.onAssignPermissions,
        hidden: !actions.can("role:assign_permission"),
        more: true,
        disabled: (role) => role.isSystem,
      },
      {
        label: "删除",
        icon: Trash2,
        onClick: actions.onDelete,
        hidden: !actions.can("role:delete"),
        more: true,
        destructive: true,
        disabled: (role) => role.isSystem,
        separatorBefore: true,
      },
    ]),
  ];
}
