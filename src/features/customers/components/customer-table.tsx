"use client";

import { useMemo, useState } from "react";

import { Plus } from "lucide-react";

import { DetailDrawer } from "@/components/common/detail-drawer";
import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { useServerTable } from "@/components/data-table/use-server-table";
import { Button } from "@/components/ui/button";
import { useRowDialog } from "@/hooks/use-row-dialog";

import { formatDateTime } from "@/lib/format-date";

import { CUSTOMER_STAGE_LABELS, getCustomerSourceLabel } from "../constants";
import type { CustomerListParams } from "../schema";
import type { CustomerListRow, CustomerOwnerOption } from "../types";
import { createCustomerColumns } from "./customer-columns";
import { CustomerFormDialog } from "./customer-form-dialog";
import { DeleteCustomerDialog } from "./delete-customer-dialog";
import { CustomerFollowUpPanel } from "./customer-follow-up-panel";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";
import { Checkbox } from "@/components/ui/checkbox";
import { CustomerStagePanel } from "./customer-stage-panel";
import { AttachmentManager } from "@/features/files/components/attachment-manager";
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
const stageOptions = Object.entries(CUSTOMER_STAGE_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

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
  const [followVersion, setFollowVersion] = useState(0);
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
      <DataTableSearch
        value={params.q}
        placeholder="搜索姓名、电话或来源..."
        resetKeys={["followUp", "stage"]}
        actions={
          canCreate && (
            <Button onClick={() => showForm()}>
              <Plus />
              新增客户
            </Button>
          )
        }
      >
        <select
          aria-label="按阶段筛选"
          value={params.stage ?? ""}
          onChange={(event) =>
            updateUrl({ stage: event.target.value || null }, true)
          }
          className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
        >
          <option value="">全部阶段</option>
          {stageOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 px-1 text-sm">
          <Checkbox
            checked={onlyFollowUpToday}
            onCheckedChange={(checked) =>
              updateUrl({ followUp: checked ? "today" : null }, true)
            }
          />
          今天及逾期
        </label>
      </DataTableSearch>

      <DataTable table={table} emptyMessage="没有找到符合条件的客户" />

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
          <CustomerStagePanel
            key={`stage-${viewRow.id}`}
            customerId={viewRow.id}
            initialStage={viewRow.stage}
            open={view.open}
            refreshKey={followVersion}
          />
          <CustomerFollowUpPanel
            key={viewRow.id}
            customerId={viewRow.id}
            open={view.open}
            canFollow={canFollow}
            onSaved={() => {
              setFollowVersion((v) => v + 1);
            }}
          />
          <AttachmentManager
            key={`attachments-${viewRow.id}`}
            resourceType="customer"
            resourceId={viewRow.id}
            open={view.open}
            canUpload={canUpdate}
            canDelete={canUpdate}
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
