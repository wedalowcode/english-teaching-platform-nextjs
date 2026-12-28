"use client";

import type { ColumnDef, RowData } from "@tanstack/react-table";
import type { LucideIcon } from "lucide-react";

import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type RowAction<T> = {
  label: string;
  icon: LucideIcon;
  onClick: (row: T) => void;
  hidden?: boolean;
  more?: boolean;
  destructive?: boolean;
};

// 创建通用的表格操作列
export function createActionsColumn<T extends RowData>(
  actions: RowAction<T>[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<any, T> {
  return {
    id: "actions",
    header: "操作",
    cell: ({ row }) => {
      const visible = actions.filter((action) => !action.hidden);
      const more = visible.filter((action) => action.more);

      return (
        <div className="flex items-center gap-1">
          {visible
            .filter((action) => !action.more)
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

          {more.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="更多操作"
                  />
                }
              >
                <MoreHorizontal />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                {more.map(
                  ({ label, icon: Icon, onClick, destructive }) => (
                    <DropdownMenuItem
                      key={label}
                      variant={destructive ? "destructive" : "default"}
                      onClick={() => onClick(row.original)}
                    >
                      <Icon className="size-4" />
                      {label}
                    </DropdownMenuItem>
                  ),
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      );
    },
  };
}