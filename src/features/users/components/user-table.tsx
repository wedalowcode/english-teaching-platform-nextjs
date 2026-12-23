"use client";

import { useCallback, useMemo, useState } from "react";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { UserFormDialog } from "./user-form-dialog";
import {
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";

import { createUserColumns } from "./user-columns";

import { USER_STATUS_LABELS } from "../constants";

import type { UserListParams } from "../schema";
import type { UserListRow } from "../types";
import { UserViewDrawer } from "./user-view-drawer";
import { ResetPasswordDialog } from "./reset-password-dialog";
import { DeleteUserDialog } from "./delete-user-dialog";
import { changeUserStatusAction } from "../actions";

import { useCan } from "@/features/permissions/provider";
type UserTableProps = {
  rows: UserListRow[];
  total: number;
  params: UserListParams;
};

// TanStack Table v9 需要显式声明启用的特性
// 用 tableFeatures() 构造，官方推荐写法，便于类型推导和校验
const features = tableFeatures({
  rowPaginationFeature,
  rowSortingFeature,
});

export function UserTable({ rows, total, params }: UserTableProps) {
  const updateUrl = useTableUrlState();
  const router = useRouter();
  const can = useCan();
  const [createOpen, setCreateOpen] = useState(false);
  // 当前正在查看的用户
  const [selectedUser, setSelectedUser] = useState<UserListRow | null>(null);

  const [viewOpen, setViewOpen] = useState(false);
  // 搜索框状态
  const [search, setSearch] = useState(params.q);

  // 账号状态筛选
  const [status, setStatus] = useState<UserListParams["status"]>(params.status);
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  // URL 参数变化（浏览器前进后退）时，同步筛选条件
  // 用上一次的参数做比较，在渲染阶段直接修正状态，避免在 effect 里 setState
  const [lastParams, setLastParams] = useState({
    q: params.q,
    status: params.status,
  });

  if (lastParams.q !== params.q || lastParams.status !== params.status) {
    setLastParams({
      q: params.q,
      status: params.status,
    });
    setSearch(params.q);
    setStatus(params.status);
  }

  // 点击查询：把筛选条件写入 URL，并回到第一页
  function handleSearch() {
    updateUrl(
      {
        q: search.trim() || null,
        status: status || null,
      },
      true,
    );
  }

  // 点击重置：清空筛选条件
  function handleReset() {
    setSearch("");
    setStatus("");

    updateUrl(
      {
        q: null,
        status: null,
      },
      true,
    );
  }

  // 当前分页状态
  const pagination: PaginationState = {
    pageIndex: params.page - 1,
    pageSize: params.pageSize,
  };

  // 当前排序状态
  const sorting: SortingState = [
    {
      id: params.sort,
      desc: params.order === "desc",
    },
  ];

  // 启用/禁用账号
  const handleToggleStatus = useCallback(
    async (user: UserListRow) => {
      const nextStatus =
        user.status === "active" ? "disabled" : "active";

      const result = await changeUserStatusAction(user.id, {
        status: nextStatus,
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message ?? "账号状态已更新");

      // 服务端数据变了，刷新列表
      router.refresh();
    },
    [router],
  );

  const columns = useMemo(
    () =>
      createUserColumns({
        onView: (user) => {
          setSelectedUser(user);
          setViewOpen(true);
        },

        onEdit: (user) => {
          setSelectedUser(user);
          setEditOpen(true);
        },

        onDelete: (user) => {
          setSelectedUser(user);
          setDeleteOpen(true);
        },

        onResetPassword: (user) => {
          setSelectedUser(user);
          setResetOpen(true);
        },

        onToggleStatus: handleToggleStatus,

        can,
      }),
    [handleToggleStatus, can],
  );

  const table = useTable({
    features,

    data: rows,
    columns,

    // 服务端分页
    manualPagination: true,

    // 服务端排序
    manualSorting: true,

    // 服务端已经查询出总页数
    pageCount: Math.ceil(total / params.pageSize),

    // 使用真实用户 ID 作为行标识
    getRowId: (row) => row.id,

    state: {
      pagination,
      sorting,
    },

    // 分页变化时更新 URL
    onPaginationChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(pagination) : updater;

      updateUrl({
        page: next.pageIndex + 1,
        pageSize: next.pageSize,
      });
    },

    // 排序变化时更新 URL
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;

      const first = next[0];

      updateUrl(
        {
          sort: first?.id ?? "createdAt",
          order: first?.desc ? "desc" : "asc",
        },
        true,
      );
    },
  });

  return (
    <div className="space-y-4">
      {/* 查询条件 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="搜索姓名、邮箱或手机号..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            // 按回车直接查询
            if (event.key === "Enter") {
              handleSearch();
            }
          }}
          className="sm:max-w-sm"
        />

        <select
          className="h-9 rounded-md border bg-background px-2 text-sm"
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as UserListParams["status"])
          }
        >
          <option value="">全部状态</option>

          {Object.entries(USER_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <Button onClick={handleSearch}>查询</Button>

          <Button variant="outline" onClick={handleReset}>
            重置
          </Button>
        </div>
      </div>

      {/* 表格 */}
      <DataTable
        table={table}
        emptyMessage="暂无符合条件的用户"
        toolbar={
          <div className="flex justify-end">
            {can("user:create") && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus />
                新增用户
              </Button>
            )}
          </div>
        }
      />

      <UserFormDialog
        mode="create"
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
      <UserViewDrawer
        user={selectedUser}
        open={viewOpen}
        onOpenChange={setViewOpen}
      />
      <UserFormDialog
        mode="edit"
        user={selectedUser}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <ResetPasswordDialog
        userId={selectedUser?.id ?? null}
        open={resetOpen}
        onOpenChange={setResetOpen}
      />
      <DeleteUserDialog
        user={selectedUser}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
      {/* 分页 */}
      <DataTablePagination table={table} totalRecords={total} />
    </div>
  );
}
