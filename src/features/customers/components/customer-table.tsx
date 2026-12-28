"use client";

import { useMemo, useState, useCallback } from "react";

import { Plus } from "lucide-react";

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

import { createCustomerColumns } from "./customer-columns";

import type { CustomerListParams } from "../schema";
import type { CustomerListRow, CustomerOwnerOption } from "../types";
import { CustomerCreateDialog } from "./customer-create-dialog";
import { CustomerEditDialog } from "./customer-edit-dialog";
// 显式启用分页和排序特性
const features = tableFeatures({
  rowPaginationFeature,
  rowSortingFeature,
});

type CustomerTableProps = {
  rows: CustomerListRow[];
  total: number;
  params: CustomerListParams;

  currentUser: CustomerOwnerOption;
  canCreate: boolean;
  canUpdate: boolean;
};

export function CustomerTable({
  rows,
  total,
  params,
  currentUser,
  canCreate,
  canUpdate,
}: CustomerTableProps) {
  // 搜索框状态
  const [search, setSearch] = useState(params.q);

  // 新增客户弹窗是否打开
  const [createOpen, setCreateOpen] = useState(false);

  // URL 参数变化时同步搜索框
  const [lastQuery, setLastQuery] = useState(params.q);

  if (lastQuery !== params.q) {
    setLastQuery(params.q);
    setSearch(params.q);
  }

  const updateUrl = useTableUrlState();
  const [editCustomer, setEditCustomer] = useState<CustomerListRow | null>(
    null,
  );

  const [editOpen, setEditOpen] = useState(false);

  const handleEdit = useCallback((customer: CustomerListRow) => {
    setEditCustomer(customer);
    setEditOpen(true);
  }, []);
  // 点击查询
  function handleSearch() {
    updateUrl(
      {
        q: search.trim() || null,
      },
      true,
    );
  }

  // 点击重置
  function handleReset() {
    setSearch("");

    updateUrl(
      {
        q: null,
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

  // 创建列定义
  const columns = useMemo(
    () => createCustomerColumns(handleEdit, canUpdate),
    [handleEdit, canUpdate],
  );
  // 创建表格实例
  const table = useTable({
    features,

    data: rows,
    columns,

    manualPagination: true,
    manualSorting: true,

    enableSortingRemoval: false,

    pageCount: Math.ceil(total / params.pageSize),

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
          placeholder="搜索客户姓名、电话或来源..."
          value={search}
          maxLength={100}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleSearch();
            }
          }}
          className="sm:max-w-sm"
        />

        <div className="flex items-center gap-2">
          <Button onClick={handleSearch}>查询</Button>

          <Button variant="outline" onClick={handleReset}>
            重置
          </Button>
        </div>
      </div>

      {/* 客户表格 */}
      <DataTable
        table={table}
        emptyMessage="没有找到符合条件的客户"
        toolbar={
          <div className="flex justify-end">
            {canCreate && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus />
                新增客户
              </Button>
            )}
          </div>
        }
      />

      <CustomerCreateDialog
        currentUser={currentUser}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
      <CustomerEditDialog
        key={editCustomer?.id ?? "empty"}
        customer={editCustomer}
        currentUser={currentUser}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      {/* 分页 */}
      <DataTablePagination table={table} totalRecords={total} />
    </div>
  );
}
