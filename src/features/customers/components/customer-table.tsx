"use client";

import { useMemo } from "react";

import { Plus } from "lucide-react";

import { DetailDrawer } from "@/components/common/detail-drawer";
import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { useServerTable } from "@/components/data-table/use-server-table";
import { Button } from "@/components/ui/button";
import { useRowDialog } from "@/hooks/use-row-dialog";

import { formatDateTime } from "@/lib/format-date";

import { getCustomerSourceLabel } from "../constants";
import type { CustomerListParams } from "../schema";
import type { CustomerListRow, CustomerOwnerOption } from "../types";
import { createCustomerColumns } from "./customer-columns";
import { CustomerFormDialog } from "./customer-form-dialog";
import { DeleteCustomerDialog } from "./delete-customer-dialog";
import { CustomerFollowUpPanel } from "./customer-follow-up-panel";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";
import { Checkbox } from "@/components/ui/checkbox";
type CustomerTableProps = {
  rows: CustomerListRow[];
  total: number;
  params: CustomerListParams;

  currentUser: CustomerOwnerOption;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canFollow: boolean;
};

export function CustomerTable({
  rows,
  total,
  params,
  currentUser,
  canCreate,
  canUpdate,
  canDelete,
  canFollow,
}: CustomerTableProps) {
  // 新增/编辑弹窗：form.row 为 null 表示新增
  const form = useRowDialog<CustomerListRow>();

  // 详情抽屉
  const view = useRowDialog<CustomerListRow>();

  const showView = view.show;
  const showForm = form.show;
  // 删除客户弹窗
  const remove = useRowDialog<CustomerListRow>();
  const updateUrl = useTableUrlState();
  const onlyFollowUpToday = params.followUp === "today";
  // 创建列定义
  const columns = useMemo(
    () =>
      createCustomerColumns({
        onView: showView,
        onFollowUp: showView,
        onEdit: showForm,
        onDelete: remove.show,
        canUpdate,
        canDelete,
        canFollow,
      }),
    [showView, showForm, remove.show, canUpdate, canDelete, canFollow],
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
      {/* 查询条件 */}
      <DataTableSearch
        value={params.q}
        placeholder="搜索客户姓名、电话或来源..."
      />
      <div className="flex items-center gap-2">
        <Checkbox
          id="follow-up-today"
          checked={onlyFollowUpToday}
          onCheckedChange={(checked) =>
            updateUrl(
              {
                followUp: checked ? "today" : null,
              },
              true,
            )
          }
        />

        <label htmlFor="follow-up-today" className="cursor-pointer text-sm">
          今天及逾期
        </label>
      </div>
      {/* 客户表格 */}
      <DataTable
        table={table}
        emptyMessage="没有找到符合条件的客户"
        toolbar={
          canCreate && (
            <div className="flex justify-end">
              <Button onClick={() => showForm()}>
                <Plus />
                新增客户
              </Button>
            </div>
          )
        }
      />

      <DataTablePagination table={table} totalRecords={total} />

      <CustomerFormDialog
        key={form.row?.id ?? "create"}
        customer={form.row}
        currentUser={currentUser}
        open={form.open}
        onOpenChange={form.onOpenChange}
      />

      {viewRow && (
        <DetailDrawer
          title="客户详情"
          columns={2}
          open={view.open}
          onOpenChange={view.onOpenChange}
          items={[
            ["客户编号", viewRow.id],
            ["客户姓名", viewRow.name],
            ["联系电话", viewRow.phone],
            ["客户来源", getCustomerSourceLabel(viewRow.source)],
            ["客户负责人", viewRow.ownerName || "未分配"],
            ["客户创建人", viewRow.createdByName || "未知"],
            ["创建时间", formatDateTime(viewRow.createdAt)],
            ["最近更新时间", formatDateTime(viewRow.updatedAt)],
          ]}
        >
          <CustomerFollowUpPanel
            key={viewRow.id}
            customerId={viewRow.id}
            open={view.open}
            canFollow={canFollow}
          />
        </DetailDrawer>
      )}
      <DeleteCustomerDialog
        customer={remove.row}
        open={remove.open}
        onOpenChange={remove.onOpenChange}
      />
    </div>
  );
}
