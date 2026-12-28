"use client";

import type { ColumnDef } from "@tanstack/react-table";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Pencil,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { formatDateTime } from "@/lib/format-date";

import {
  getCustomerSourceLabel,
} from "../constants";

import type { CustomerListRow } from "../types";

// 可排序的表头
function SortableHeader({
  column,
  title,
}: {
  column: {
    getIsSorted: () => false | "asc" | "desc";
    getToggleSortingHandler: () => ((event: unknown) => void) | undefined;
  };
  title: string;
}) {
  const sorted = column.getIsSorted();

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3"
      onClick={column.getToggleSortingHandler()}
    >
      {title}

      {sorted === "asc" ? (
        <ArrowUp className="ml-2 size-4" />
      ) : sorted === "desc" ? (
        <ArrowDown className="ml-2 size-4" />
      ) : (
        <ArrowUpDown className="ml-2 size-4 opacity-50" />
      )}
    </Button>
  );
}

// 创建客户列表列定义
export function createCustomerColumns(
  onEdit?: (customer: CustomerListRow) => void,
  canUpdate = false,
):
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ColumnDef<any, CustomerListRow>[] {
  return [
    {
      accessorKey: "id",
      header: "客户编号",
      cell: ({ row }) => (
        <span className="font-mono text-sm">
          {row.original.id}
        </span>
      ),
    },

    {
      accessorKey: "name",
      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="客户姓名"
        />
      ),
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.name}
        </span>
      ),
    },

    {
      accessorKey: "phone",
      header: "联系电话",
      cell: ({ row }) => row.original.phone,
    },

    {
      accessorKey: "source",
      header: "客户来源",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {getCustomerSourceLabel(row.original.source)}
        </span>
      ),
    },

    {
      accessorKey: "ownerName",
      header: "客户负责人",
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.ownerName || "未分配"}
        </span>
      ),
    },

    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="创建时间"
        />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },

    {
      id: "actions",
      header: "操作",
      cell: ({ row }) => {
        if (!canUpdate || !onEdit) {
          return null;
        }

        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(row.original)}
          >
            <Pencil className="mr-1 size-4" />
            编辑
          </Button>
        );
      },
    },
  ];
}