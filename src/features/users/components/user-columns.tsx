"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { getUserStatusLabel } from "../constants";
import { formatDateTime } from "@/lib/format-date";

import type { UserListRow } from "../types";

import type { PermissionCode } from "@/features/permissions/constants";

// 操作列用到的回调
export type UserColumnActions = {
  onView: (user: UserListRow) => void;
  onEdit: (user: UserListRow) => void;
  onDelete: (user: UserListRow) => void;
  onResetPassword: (user: UserListRow) => void;
  // 修改用户账号状态
  onToggleStatus: (user: UserListRow) => void;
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

// 创建用户列表列定义
// TanStack Table v9 的第一个泛型参数是 features，
// 列定义无法预知表格启用了哪些 features，因此这里放宽为 any
export function createUserColumns(
  actions: UserColumnActions,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<any, UserListRow>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <SortableHeader column={column} title="姓名" />,
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
      ),
    },

    {
      accessorKey: "email",
      header: ({ column }) => <SortableHeader column={column} title="邮箱" />,
    },

    {
      accessorKey: "phone",
      header: "手机号",
      cell: ({ row }) => <span>{row.original.phone || "-"}</span>,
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
        const user = row.original;

        const canView = actions.can("user:read");
        const canEdit = actions.can("user:update");
        const canDelete = actions.can("user:delete");
        const canResetPassword = actions.can("user:reset_password");
        const canChangeStatus = actions.can("user:change_status");

        // 下拉菜单里只要有一项可用就显示
        const hasMoreActions =
          canDelete || canResetPassword || canChangeStatus;

        return (
          <div className="flex items-center gap-1">
            {canView && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => actions.onView(user)}
              >
                查看
              </Button>
            )}

            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => actions.onEdit(user)}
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
                  {canDelete && (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => actions.onDelete(user)}
                    >
                      删除
                    </DropdownMenuItem>
                  )}

                  {canResetPassword && (
                    <DropdownMenuItem
                      onClick={() => actions.onResetPassword(user)}
                    >
                      重置密码
                    </DropdownMenuItem>
                  )}

                  {canChangeStatus && (
                    <DropdownMenuItem
                      onClick={() => actions.onToggleStatus(user)}
                    >
                      {user.status === "active" ? "禁用账号" : "启用账号"}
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
