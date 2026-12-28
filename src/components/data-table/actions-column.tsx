"use client";

import type { ColumnDef, RowData } from "@tanstack/react-table";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

type RowAction<T> = {
  label: string;
  icon: LucideIcon;
  onClick: (row: T) => void;
  hidden?: boolean;
};

// 创建通用的表格操作列
export function createActionsColumn<T extends RowData>(
  actions: RowAction<T>[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<any, T> {
  return {
    id: "actions",
    header: "操作",
    cell: ({ row }) => (
      <div className="flex gap-1">
        {actions
          .filter((action) => !action.hidden)
          .map(({ label, icon: Icon, onClick }) => (
            <Button
              key={label}
              variant="ghost"
              size="sm"
              onClick={() => onClick(row.original)}
            >
              <Icon className="size-4" />
              {label}
            </Button>
          ))}
      </div>
    ),
  };
}
