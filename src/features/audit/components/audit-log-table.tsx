"use client";

import { useMemo, useState } from "react";

import {
  rowPaginationFeature,
  tableFeatures,
  useTable,
  type PaginationState,
} from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";

import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_VALUES,
  AUDIT_OUTCOME_LABELS,
} from "../constants";

import { createAuditLogColumns } from "./audit-log-columns";

import type { AuditLogListParams } from "../schema";
import type { AuditLogListRow } from "../types";

// 启用表格分页特性
const features = tableFeatures({
  rowPaginationFeature,
});

type AuditLogTableProps = {
  rows: AuditLogListRow[];
  total: number;
  params: AuditLogListParams;
};

export function AuditLogTable({
  rows,
  total,
  params,
}: AuditLogTableProps) {
  // 查询表单状态
  const [filters, setFilters] = useState({
    q: params.q,
    action: params.action,
    outcome: params.outcome,
    startDate: params.startDate,
    endDate: params.endDate,
  });

  // 服务端参数变化后同步表单
  const paramsKey = JSON.stringify([
    params.q,
    params.action,
    params.outcome,
    params.startDate,
    params.endDate,
  ]);

  const [lastParamsKey, setLastParamsKey] = useState(paramsKey);

  if (lastParamsKey !== paramsKey) {
    setLastParamsKey(paramsKey);

    setFilters({
      q: params.q,
      action: params.action,
      outcome: params.outcome,
      startDate: params.startDate,
      endDate: params.endDate,
    });
  }

  // 更新 URL 参数
  const updateUrl = useTableUrlState();

  // 点击查询
  function handleSearch() {
    updateUrl(
      {
        q: filters.q.trim() || null,
        action: filters.action || null,
        outcome: filters.outcome || null,
        startDate: filters.startDate || null,
        endDate: filters.endDate || null,
      },
      true,
    );
  }

  // 点击重置
  function handleReset() {
    setFilters({
      q: "",
      action: "",
      outcome: "",
      startDate: "",
      endDate: "",
    });

    updateUrl(
      {
        q: null,
        action: null,
        outcome: null,
        startDate: null,
        endDate: null,
      },
      true,
    );
  }

  // 当前分页状态
  const pagination: PaginationState = {
    pageIndex: params.page - 1,
    pageSize: params.pageSize,
  };

  // 创建表格列
  const columns = useMemo(
    () => createAuditLogColumns(),
    [],
  );

  // 创建表格实例
  const table = useTable({
    features,

    data: rows,
    columns,

    // 服务端分页
    manualPagination: true,

    // 服务端计算总页数
    pageCount: Math.max(
      1,
      Math.ceil(total / params.pageSize),
    ),

    // 使用审计日志 ID 作为行标识
    getRowId: (row) => row.id,

    state: {
      pagination,
    },

    // 分页变化时更新 URL
    onPaginationChange: (updater) => {
      const next =
        typeof updater === "function"
          ? updater(pagination)
          : updater;

      updateUrl({
        page: next.pageIndex + 1,
        pageSize: next.pageSize,
      });
    },
  });

  return (
    <div className="space-y-4">
      {/* 查询条件 */}
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            placeholder="搜索操作人、邮箱或操作对象..."
            value={filters.q}
            maxLength={100}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                q: event.target.value,
              }))
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleSearch();
              }
            }}
          />

          <select
            value={filters.action}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                action: event.target.value as typeof filters.action,
              }))
            }
            className="h-8 rounded-md border bg-background px-2 text-sm"
          >
            <option value="">全部操作类型</option>

            {AUDIT_ACTION_VALUES.map((action) => (
              <option key={action} value={action}>
                {AUDIT_ACTION_LABELS[action]}
              </option>
            ))}
          </select>

          <select
            value={filters.outcome}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                outcome: event.target.value as typeof filters.outcome,
              }))
            }
            className="h-8 rounded-md border bg-background px-2 text-sm"
          >
            <option value="">全部操作结果</option>

            {(
              ["success", "denied", "failed"] as const
            ).map((outcome) => (
              <option key={outcome} value={outcome}>
                {AUDIT_OUTCOME_LABELS[outcome]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={filters.startDate}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  startDate: event.target.value,
                }))
              }
            />

            <span className="text-sm text-muted-foreground">
              至
            </span>

            <Input
              type="date"
              value={filters.endDate}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  endDate: event.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={handleSearch}>
            查询
          </Button>

          <Button
            variant="outline"
            onClick={handleReset}
          >
            重置
          </Button>
        </div>
      </div>

      {/* 审计日志表格 */}
      <DataTable
        table={table}
        emptyMessage="没有找到符合条件的审计日志"
      />

      {/* 分页 */}
      <DataTablePagination
        table={table}
        totalRecords={total}
      />
    </div>
  );
}