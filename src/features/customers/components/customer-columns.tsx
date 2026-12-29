"use client";

import type { ColumnDef } from "@tanstack/react-table";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  MessageSquare,
  Pencil,
  Trash2,
} from "lucide-react";

import { createActionsColumn } from "@/components/data-table/actions-column";
import { Button } from "@/components/ui/button";

import { formatDateTime } from "@/lib/format-date";

import { getCustomerSourceLabel } from "../constants";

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

type CustomerColumnOptions = {
  onView: (customer: CustomerListRow) => void;
  onFollowUp: (customer: CustomerListRow) => void;
  onEdit: (customer: CustomerListRow) => void;
  onDelete: (customer: CustomerListRow) => void;
  canDelete: boolean;
  canUpdate: boolean;
  canFollow: boolean;
};

// 创建客户列表列定义
export function createCustomerColumns({
  onView,
  onFollowUp,
  onEdit,
  onDelete,
  canUpdate,
  canDelete,
  canFollow,
}: CustomerColumnOptions): // eslint-disable-next-line @typescript-eslint/no-explicit-any
ColumnDef<any, CustomerListRow>[] {
  return [
    {
      accessorKey: "id",
      header: "客户编号",
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.id}</span>
      ),
    },

    {
      accessorKey: "name",
      header: ({ column }) => (
        <SortableHeader column={column} title="客户姓名" />
      ),
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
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
        <span className="text-sm">{row.original.ownerName || "未分配"}</span>
      ),
    },

    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <SortableHeader column={column} title="创建时间" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },
    {
      accessorKey: "lastFollowAt",
      header: ({ column }) => (
        <SortableHeader column={column} title="最近跟进" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.lastFollowAt
            ? formatDateTime(row.original.lastFollowAt)
            : "暂无跟进"}
        </span>
      ),
    },
    {
      accessorKey: "nextFollowAt",
      header: ({ column }) => (
        <SortableHeader column={column} title="下次跟进" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.nextFollowAt
            ? formatDateTime(row.original.nextFollowAt)
            : "未安排"}
        </span>
      ),
    },
    createActionsColumn<CustomerListRow>([
      {
        label: "查看",
        icon: Eye,
        onClick: onView,
      },
      {
        label: "跟进",
        icon: MessageSquare,
        onClick: onFollowUp,
        hidden: !canFollow,
      },
      {
        label: "修改",
        icon: Pencil,
        onClick: onEdit,
        hidden: !canUpdate,
      },
      {
        label: "删除",
        icon: Trash2,
        onClick: onDelete,
        hidden: !canDelete,
        more: true,
        destructive: true,
      },
    ]),
  ];
}
