"use client";

import type { ColumnDef } from "@tanstack/react-table";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  MoreHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { RoleListRow } from "../types";
import { getRoleTypeLabel } from "../constants";
import { formatDateTime } from "@/lib/format-date";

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
  actions: RoleColumnActions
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

    // 操作列
    {
      id: "actions",
      header: "操作",
      cell: ({ row }) => {
        const role = row.original;

        const canView = actions.can("role:read");
        const canEdit = actions.can("role:update");
        const canAssignUsers = actions.can("role:assign_users");
        const canAssignPermissions = actions.can("role:assign_permission");
        const canDelete = actions.can("role:delete");

        // 下拉菜单里只要有一项可用就显示
        const hasMoreActions =
          canAssignUsers || canAssignPermissions || canDelete;

        return (
          <div className="flex items-center gap-1">
            {canView && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => actions.onView(role)}
              >
                查看
              </Button>
            )}

            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                disabled={role.isSystem}
                onClick={() => actions.onEdit(role)}
              >
                修改
              </Button>
            )}

            {hasMoreActions && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="更多操作"
                    />
                  }
                >
                  <MoreHorizontal />
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end">
                  {canAssignUsers && (
                    <DropdownMenuItem
                      onClick={() => actions.onAssignUsers(role)}
                    >
                      分配用户
                    </DropdownMenuItem>
                  )}

                  {canAssignPermissions && (
                    <DropdownMenuItem
                      disabled={role.isSystem}
                      onClick={() => actions.onAssignPermissions(role)}
                    >
                      分配权限
                    </DropdownMenuItem>
                  )}

                  {(canAssignUsers || canAssignPermissions) && canDelete && (
                    <DropdownMenuSeparator />
                  )}

                  {canDelete && (
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={role.isSystem}
                      onClick={() => actions.onDelete(role)}
                    >
                      删除
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        );
      },
    },
  ];
}
