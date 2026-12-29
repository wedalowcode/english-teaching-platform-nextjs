"use client";

import { useCallback, useMemo } from "react";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { DetailDrawer } from "@/components/common/detail-drawer";
import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { useServerTable } from "@/components/data-table/use-server-table";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";
import { Button } from "@/components/ui/button";
import { useRowDialog } from "@/hooks/use-row-dialog";

import { formatDateTime } from "@/lib/format-date";

import { useCan } from "@/features/permissions/provider";

import { changeUserStatusAction } from "../actions";

import { getUserStatusLabel, USER_STATUS_LABELS } from "../constants";

import type { UserListParams } from "../schema";
import type { UserListRow } from "../types";

import { DeleteUserDialog } from "./delete-user-dialog";
import { ResetPasswordDialog } from "./reset-password-dialog";
import { createUserColumns } from "./user-columns";
import { UserFormDialog } from "./user-form-dialog";

type UserTableProps = {
  rows: UserListRow[];
  total: number;
  params: UserListParams;
};

export function UserTable({ rows, total, params }: UserTableProps) {
  const updateUrl = useTableUrlState();
  const router = useRouter();
  const can = useCan();

  // 新增/编辑弹窗：form.row 为 null 表示新增
  const form = useRowDialog<UserListRow>();

  // 详情抽屉
  const view = useRowDialog<UserListRow>();

  // 重置密码弹窗
  const resetPassword = useRowDialog<UserListRow>();

  // 删除用户弹窗
  const remove = useRowDialog<UserListRow>();

  // 启用/禁用账号
  const handleToggleStatus = useCallback(
    async (user: UserListRow) => {
      const nextStatus = user.status === "active" ? "disabled" : "active";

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

  const showView = view.show;
  const showForm = form.show;
  const showResetPassword = resetPassword.show;
  const showRemove = remove.show;

  // 创建列定义
  const columns = useMemo(
    () =>
      createUserColumns({
        onView: showView,
        onEdit: showForm,
        onDelete: showRemove,
        onResetPassword: showResetPassword,
        onToggleStatus: handleToggleStatus,
        can,
      }),
    [
      showView,
      showForm,
      showRemove,
      showResetPassword,
      handleToggleStatus,
      can,
    ],
  );

  // 服务端分页、排序与查询参数同步
  const table = useServerTable({
    rows,
    total,
    params,
    columns,
    getRowId: (row) => row.id,
  });

  const viewRow = view.row;

  return (
    <div className="space-y-4">
      <DataTableSearch
        value={params.q}
        placeholder="搜索姓名、邮箱或手机号..."
        resetKeys={["status"]}
        actions={
          can("user:create") && (
            <Button onClick={() => showForm()}>
              <Plus />
              新增用户
            </Button>
          )
        }
      >
        <select
          aria-label="按账号状态筛选"
          value={params.status}
          onChange={(event) =>
            updateUrl({ status: event.target.value || null }, true)
          }
          className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
        >
          <option value="">全部状态</option>

          {Object.entries(USER_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </DataTableSearch>

      <DataTable table={table} emptyMessage="暂无符合条件的用户" />

      <DataTablePagination table={table} totalRecords={total} />

      <UserFormDialog
        key={form.row?.id ?? "create"}
        user={form.row}
        open={form.open}
        onOpenChange={form.onOpenChange}
      />

      {viewRow && (
        <DetailDrawer
          title="用户详情"
          columns={2}
          open={view.open}
          onOpenChange={view.onOpenChange}
          items={[
            ["姓名", viewRow.name],
            ["邮箱", viewRow.email],
            ["手机号", viewRow.phone || "-"],
            ["账号状态", getUserStatusLabel(viewRow.status)],
            ["创建时间", formatDateTime(viewRow.createdAt)],
          ]}
        />
      )}

      <ResetPasswordDialog
        key={resetPassword.row?.id ?? "reset"}
        userId={resetPassword.row?.id ?? null}
        open={resetPassword.open}
        onOpenChange={resetPassword.onOpenChange}
      />

      <DeleteUserDialog
        user={remove.row}
        open={remove.open}
        onOpenChange={remove.onOpenChange}
      />
    </div>
  );
}
