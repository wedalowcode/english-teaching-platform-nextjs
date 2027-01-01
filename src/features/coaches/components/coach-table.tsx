"use client";

import { useMemo } from "react";

import { Pencil, Plus } from "lucide-react";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { useServerTable } from "@/components/data-table/use-server-table";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";

import { useCan } from "@/features/permissions/provider";

import { COACH_STATUS_LABELS } from "../constants";

import type { CoachListParams } from "../schema";

import type { CoachListRow } from "../types";

import { CoachFormDialog } from "./coach-form-dialog";

import { createCoachColumns } from "./coach-columns";

type CoachTableProps = {
  rows: CoachListRow[];
  total: number;
  params: CoachListParams;
};

export function CoachTable({
  rows,
  total,
  params,
}: CoachTableProps) {
  // URL 查询参数更新
  const updateUrl = useTableUrlState();

  // 当前用户的权限判断方法
  const can = useCan();

  // 创建列定义
  const columns = useMemo(() => createCoachColumns(), []);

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
        placeholder="搜索姓名、手机号或学校..."
        resetKeys={["status"]}
      >
        <select
          aria-label="按教练状态筛选"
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

          {Object.entries(COACH_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </DataTableSearch>

      <DataTable
        table={table}
        emptyMessage="暂无符合条件的教练"
        toolbarActions={[
          {
            label: "新增教练",
            icon: Plus,
            hidden: !can("coach:create"),
            dialog: (props) => (
              <CoachFormDialog
                open={props.open}
                onOpenChange={props.onOpenChange}
              />
            ),
          },
        ]}
        rowActions={[
          {
            label: "修改",
            icon: Pencil,
            hidden: !can("coach:update"),
            dialog: (props) => (
              <CoachFormDialog
                coach={props.row}
                open={props.open}
                onOpenChange={props.onOpenChange}
              />
            ),
          },
        ]}
      />
      <DataTablePagination table={table} totalRecords={total} />
    </div>
  );
}
