"use client";

import { useMemo } from "react";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";

import { useServerTable } from "@/components/data-table/use-server-table";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";

import { TRIAL_APPLICATION_STATUS_LABELS } from "../constants";

import type { TrialApplicationListParams } from "../schema";

import type { TrialApplicationListRow } from "../types";

import { createTrialApplicationColumns } from "./trial-application-columns";

import { ClipboardList, Plus } from "lucide-react";

import type { RowAction } from "@/components/data-table/actions-column";

import { useCan } from "@/features/permissions/provider";

import { CreateTrialApplicationDialog } from "./create-trial-application-dialog";
import { TrialApplicationProcessDrawer } from "./trial-application-process-drawer";
type TrialApplicationTableProps = {
  rows: TrialApplicationListRow[];
  total: number;
  params: TrialApplicationListParams;
};

export function TrialApplicationTable({
  rows,
  total,
  params,
}: TrialApplicationTableProps) {
  // URL 查询参数更新
  const updateUrl = useTableUrlState();
  const can = useCan();
  // 创建列定义
  const columns = useMemo(() => createTrialApplicationColumns(), []);

  // 服务端分页、排序与查询参数同步
  const table = useServerTable({
    rows,
    total,
    params,
    columns,
    getRowId: (row) => row.id,
  });

  const rowActions: RowAction<TrialApplicationListRow>[] = [
    {
      label: (row) => {
        if (row.status === "processing") {
          return "继续处理";
        }

        if (row.status === "scheduled") {
          return "查看安排";
        }

        return "处理";
      },

      icon: ClipboardList,

      hidden: !can("trial_application:review"),

      disabled: (row) =>
        row.status === "rejected" || row.status === "cancelled",

      dialog: ({ row, ...props }) =>
        row && (
          <TrialApplicationProcessDrawer
            applicationId={row.id}
            open={props.open}
            onOpenChange={props.onOpenChange}
          />
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <DataTableSearch
        value={params.q}
        placeholder="搜索客户、学生或申请人..."
        resetKeys={["status"]}
      >
        <select
          aria-label="按申请状态筛选"
          value={params.status ?? ""}
          onChange={(event) =>
            updateUrl(
              {
                status: event.target.value || null,
              },
              true,
            )
          }
          className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
        >
          <option value="">全部状态</option>

          {Object.entries(TRIAL_APPLICATION_STATUS_LABELS).map(
            ([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ),
          )}
        </select>
      </DataTableSearch>

      <DataTable
        table={table}
        emptyMessage="暂无符合条件的试听申请"
        toolbarActions={[
          {
            label: "新增试听",
            icon: Plus,

            // 只有拥有提交试听申请权限的用户才能看到
            hidden: !can("customer:apply_trial"),

            dialog: (props) => (
              <CreateTrialApplicationDialog
                open={props.open}
                onOpenChange={props.onOpenChange}
              />
            ),
          },
        ]}
        rowActions={rowActions}
      />
      <DataTablePagination table={table} totalRecords={total} />
    </div>
  );
}
