"use client";

import { Fragment } from "react";

import type { ColumnDef, RowData } from "@tanstack/react-table";
import type { LucideIcon } from "lucide-react";

import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type RowAction<T> = {
  label: string | ((row: T) => string);
  icon: LucideIcon;
  onClick: (row: T) => void;
  hidden?: boolean;
  more?: boolean;
  destructive?: boolean;
  disabled?: boolean | ((row: T) => boolean);
  // 在下拉菜单中与上一项之间显示分隔线
  separatorBefore?: boolean;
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
      const rowData = row.original;

      const visible = actions.filter((action) => !action.hidden);
      const more = visible.filter((action) => action.more);

      const resolveLabel = (action: RowAction<T>) =>
        typeof action.label === "function"
          ? action.label(rowData)
          : action.label;

      const resolveDisabled = (action: RowAction<T>) =>
        typeof action.disabled === "function"
          ? action.disabled(rowData)
          : (action.disabled ?? false);

      return (
        <div className="flex items-center gap-1">
          {visible
            .filter((action) => !action.more)
            .map((action, index) => {
              const label = resolveLabel(action);
              const Icon = action.icon;

              return (
                <Button
                  key={`${label}-${index}`}
                  variant="ghost"
                  size="sm"
                  disabled={resolveDisabled(action)}
                  className={action.destructive ? "text-destructive" : undefined}
                  onClick={() => action.onClick(rowData)}
                >
                  <Icon className="size-4" />
                  {label}
                </Button>
              );
            })}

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
                {more.map((action, index) => {
                  const label = resolveLabel(action);
                  const Icon = action.icon;

                  return (
                    <Fragment key={`${label}-${index}`}>
                      {action.separatorBefore && index > 0 && (
                        <DropdownMenuSeparator />
                      )}

                      <DropdownMenuItem
                        variant={action.destructive ? "destructive" : "default"}
                        disabled={resolveDisabled(action)}
                        onClick={() => action.onClick(rowData)}
                      >
                        <Icon className="size-4" />
                        {label}
                      </DropdownMenuItem>
                    </Fragment>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      );
    },
  };
}
