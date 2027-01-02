"use client";

import { useMemo } from "react";

import {
  Eye,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  CalendarPlus,
} from "lucide-react";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { useServerTable } from "@/components/data-table/use-server-table";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";
import { Checkbox } from "@/components/ui/checkbox";

import { useCan } from "@/features/permissions/provider";

import { CUSTOMER_STAGE_LABELS } from "../constants";
import type { CustomerListParams } from "../schema";
import type { CustomerListRow, CustomerOwnerOption } from "../types";
import { CustomerDetailDrawer } from "./customer-detail-drawer";
import { createCustomerColumns } from "./customer-columns";
import { CustomerFormDialog } from "./customer-form-dialog";
import { DeleteCustomerDialog } from "./delete-customer-dialog";
import { TrialApplicationDialog } from "./trial-application-dialog";
type CustomerTableProps = {
  rows: CustomerListRow[];
  total: number;
  params: CustomerListParams;
  currentUser: CustomerOwnerOption;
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
}: CustomerTableProps) {
  const updateUrl = useTableUrlState();
  const can = useCan();

  const onlyFollowUpToday = params.followUp === "today";

  // 创建列定义
  const columns = useMemo(() => createCustomerColumns(), []);

  // 服务端分页、排序与查询参数同步
  const table = useServerTable({
    rows,
    total,
    params,
    columns,
    getRowId: (row) => row.id,
  });

  return (
    <div className="space-y-4">
      <DataTableSearch
        value={params.q}
        placeholder="搜索姓名、电话或来源..."
        resetKeys={["followUp", "stage"]}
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

      <DataTable
        table={table}
        emptyMessage="没有找到符合条件的客户"
        toolbarActions={[
          {
            label: "新增客户",
            icon: Plus,
            hidden: !can("customer:create"),
            dialog: (props) => (
              <CustomerFormDialog
                customer={null}
                currentUser={currentUser}
                open={props.open}
                onOpenChange={props.onOpenChange}
              />
            ),
          },
        ]}
        rowActions={[
          {
            label: "查看",
            icon: Eye,
            hidden: can("customer:follow"),
            dialog: (props) => (
              <CustomerDetailDrawer
                customer={props.row}
                open={props.open}
                onOpenChange={props.onOpenChange}
              />
            ),
          },
          {
            label: "跟进",
            icon: MessageSquare,
            hidden: !can("customer:follow"),
            dialog: (props) => (
              <CustomerDetailDrawer
                customer={props.row}
                open={props.open}
                onOpenChange={props.onOpenChange}
              />
            ),
          },
          {
            label: "修改",
            icon: Pencil,
            hidden: !can("customer:update"),
            dialog: (props) => (
              <CustomerFormDialog
                customer={props.row}
                currentUser={currentUser}
                open={props.open}
                onOpenChange={props.onOpenChange}
              />
            ),
          },
          {
            label: "删除",
            icon: Trash2,
            hidden: !can("customer:delete"),
            more: true,
            destructive: true,
            dialog: (props) => (
              <DeleteCustomerDialog
                customer={props.row}
                open={props.open}
                onOpenChange={props.onOpenChange}
              />
            ),
          },
          {
            label: "申请试听",
            icon: CalendarPlus,

            // 没有申请试听权限时隐藏
            hidden: !can("customer:apply_trial"),

            // 只能为本人负责且未流失的客户申请试听
            disabled: (row) =>
              row.ownerId !== currentUser.id || row.stage === "lost",

            dialog: ({ row, ...props }) =>
              row && <TrialApplicationDialog {...props} customer={row} />,
          },
        ]}
      />

      <DataTablePagination table={table} totalRecords={total} />
    </div>
  );
}
