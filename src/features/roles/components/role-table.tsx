"use client";

import { useMemo } from "react";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

import { DetailDrawer } from "@/components/common/detail-drawer";
import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { useServerTable } from "@/components/data-table/use-server-table";
import { Button } from "@/components/ui/button";
import { useRowDialog } from "@/hooks/use-row-dialog";

import { formatDateTime } from "@/lib/format-date";

import { useCan } from "@/features/permissions/provider";

import { getRoleTypeLabel } from "../constants";

import type { RoleListParams } from "../schema";
import type { RoleListRow } from "../types";

import { DeleteRoleDialog } from "./delete-role-dialog";
import { createRoleColumns } from "./role-columns";
import { RoleFormDialog } from "./role-form-dialog";

type RoleTableProps = {
  rows: RoleListRow[];
  total: number;
  params: RoleListParams;
};

export function RoleTable({ rows, total, params }: RoleTableProps) {
  const router = useRouter();
  const can = useCan();

  // 新增/编辑弹窗：form.row 为 null 表示新增
  const form = useRowDialog<RoleListRow>();

  // 详情抽屉
  const view = useRowDialog<RoleListRow>();

  // 删除角色弹窗
  const remove = useRowDialog<RoleListRow>();

  const showView = view.show;
  const showForm = form.show;
  const showRemove = remove.show;

  // 创建列定义
  const columns = useMemo(
    () =>
      createRoleColumns({
        onView: showView,

        onEdit: showForm,

        onDelete: showRemove,

        onAssignUsers: (role) => {
          router.push(`/admin/roles/${role.id}/users`);
        },

        onAssignPermissions: (role) => {
          router.push(`/admin/roles/${role.id}/permissions`);
        },

        can,
      }),
    [router, can, showView, showForm, showRemove],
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
        placeholder="搜索角色名称或编码..."
        actions={
          can("role:create") && (
            <Button onClick={() => showForm()}>
              <Plus />
              新增角色
            </Button>
          )
        }
      />

      <DataTable table={table} emptyMessage="没有找到符合条件的角色" />

      <DataTablePagination table={table} totalRecords={total} />

      <RoleFormDialog
        key={form.row?.id ?? "create"}
        role={form.row}
        open={form.open}
        onOpenChange={form.onOpenChange}
      />

      {viewRow && (
        <DetailDrawer
          title="角色详情"
          columns={2}
          open={view.open}
          onOpenChange={view.onOpenChange}
          items={[
            ["角色名称", viewRow.name],
            ["角色编码", viewRow.code],
            ["角色描述", viewRow.description || "未设置"],
            ["角色类型", getRoleTypeLabel(viewRow.isSystem)],
            ["创建时间", formatDateTime(viewRow.createdAt)],
          ]}
        />
      )}

      <DeleteRoleDialog
        role={remove.row}
        open={remove.open}
        onOpenChange={remove.onOpenChange}
      />
    </div>
  );
}
