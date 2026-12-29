"use client";

import { useMemo } from "react";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { useServerTable } from "@/components/data-table/use-server-table";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";
import { Input } from "@/components/ui/input";

import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_VALUES,
  AUDIT_OUTCOME_LABELS,
} from "../constants";

import { createAuditLogColumns } from "./audit-log-columns";

import type { AuditLogListParams } from "../schema";
import type { AuditLogListRow } from "../types";

const outcomeOptions = ["success", "denied", "failed"] as const;

type AuditLogTableProps = {
  rows: AuditLogListRow[];
  total: number;
  params: AuditLogListParams;
};

export function AuditLogTable({ rows, total, params }: AuditLogTableProps) {
  const updateUrl = useTableUrlState();

  // 创建表格列
  const columns = useMemo(() => createAuditLogColumns(), []);

  // 服务端分页与查询参数同步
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
        placeholder="搜索操作人、邮箱或操作对象..."
        resetKeys={["action", "outcome", "startDate", "endDate"]}
      >
        <select
          aria-label="按操作类型筛选"
          value={params.action}
          onChange={(event) =>
            updateUrl({ action: event.target.value || null }, true)
          }
          className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
        >
          <option value="">全部操作类型</option>

          {AUDIT_ACTION_VALUES.map((action) => (
            <option key={action} value={action}>
              {AUDIT_ACTION_LABELS[action]}
            </option>
          ))}
        </select>

        <select
          aria-label="按操作结果筛选"
          value={params.outcome}
          onChange={(event) =>
            updateUrl({ outcome: event.target.value || null }, true)
          }
          className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm"
        >
          <option value="">全部操作结果</option>

          {outcomeOptions.map((outcome) => (
            <option key={outcome} value={outcome}>
              {AUDIT_OUTCOME_LABELS[outcome]}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            aria-label="开始日期"
            value={params.startDate}
            className="w-36"
            onChange={(event) =>
              updateUrl({ startDate: event.target.value || null }, true)
            }
          />

          <span className="text-sm text-muted-foreground">至</span>

          <Input
            type="date"
            aria-label="结束日期"
            value={params.endDate}
            className="w-36"
            onChange={(event) =>
              updateUrl({ endDate: event.target.value || null }, true)
            }
          />
        </div>
      </DataTableSearch>

      <DataTable
        table={table}
        emptyMessage="没有找到符合条件的审计日志"
      />

      <DataTablePagination table={table} totalRecords={total} />
    </div>
  );
}
