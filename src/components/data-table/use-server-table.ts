"use client";

import {
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";

import { useTableUrlState } from "./use-table-url-state";

// 服务端分页表格统一启用的特性
const features = tableFeatures({
  rowPaginationFeature,
  rowSortingFeature,
});

type ServerTableOptions<TData extends RowData> = {
  rows: TData[];
  total: number;
  // TanStack Table v9 的第一个泛型参数是 features，列定义无法预知启用的特性
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<any, TData>[];
  // 不传 sort / order 时表示该表格不支持排序
  params: {
    page: number;
    pageSize: number;
    sort?: string;
    order?: "asc" | "desc";
  };
  getRowId: (row: TData) => string;
  defaultSort?: string;
};

// 服务端分页、排序与 URL 同步的通用表格 Hook
export function useServerTable<TData extends RowData>({
  rows,
  total,
  columns,
  params,
  getRowId,
  defaultSort = "createdAt",
}: ServerTableOptions<TData>) {
  const updateUrl = useTableUrlState();

  // 当前分页状态
  const pagination: PaginationState = {
    pageIndex: params.page - 1,
    pageSize: params.pageSize,
  };

  // 是否支持服务端排序
  const sortable = params.sort !== undefined;

  // 当前排序状态
  const sorting: SortingState = [
    {
      id: params.sort ?? defaultSort,
      desc: (params.order ?? "desc") === "desc",
    },
  ];

  return useTable({
    features,

    data: rows,
    columns,

    manualPagination: true,
    manualSorting: sortable,
    enableSorting: sortable,

    // 不允许第三次点击取消排序
    enableSortingRemoval: false,

    pageCount: Math.ceil(total / params.pageSize),

    getRowId,

    state: {
      pagination,
      ...(sortable ? { sorting } : {}),
    },

    // 分页变化时更新 URL
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater(pagination) : updater;

      updateUrl({
        page: next.pageIndex + 1,
        pageSize: next.pageSize,
      });
    },

    // 排序变化时更新 URL
    ...(sortable
      ? {
          onSortingChange: (
            updater: SortingState | ((old: SortingState) => SortingState),
          ) => {
            const next =
              typeof updater === "function" ? updater(sorting) : updater;

            const first = next[0];

            updateUrl(
              {
                sort: first?.id ?? defaultSort,
                order: first?.desc ? "desc" : "asc",
              },
              true,
            );
          },
        }
      : {}),
  });
}
