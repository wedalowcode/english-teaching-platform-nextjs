"use client";

import type { ColumnDef } from "@tanstack/react-table";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type { RoleListRow } from "../types";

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

// 创建角色列表列定义
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createRoleColumns(): ColumnDef<any, RoleListRow>[] {
  return [
    {
      accessorKey: "name",

      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="角色名称"
        />
      ),

      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.name}
        </span>
      ),
    },

    {
      accessorKey: "code",

      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="角色编码"
        />
      ),

      cell: ({ row }) => (
        <span className="font-mono text-sm">
          {row.original.code}
        </span>
      ),
    },

    {
      accessorKey: "description",

      header: "角色描述",

      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.description || "-"}
        </span>
      ),
    },

    {
      accessorKey: "isSystem",

      header: "角色类型",

      cell: ({ row }) => {
        const isSystem = row.original.isSystem;

        return (
          <span
            className={
              isSystem
                ? "text-sm text-blue-600"
                : "text-sm text-muted-foreground"
            }
          >
            {isSystem ? "系统角色" : "自定义角色"}
          </span>
        );
      },
    },

    {
      accessorKey: "createdAt",

      header: ({ column }) => (
        <SortableHeader
          column={column}
          title="创建时间"
        />
      ),

      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);

        return (
          <span className="text-sm text-muted-foreground">
            {date.toLocaleString("zh-CN", {
              timeZone: "Asia/Shanghai",
            })}
          </span>
        );
      },
    },
  ];
}