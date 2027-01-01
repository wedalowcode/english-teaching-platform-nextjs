"use client";

import { Fragment, type ReactNode } from "react";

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

export type DialogProps<T> = {
  row: T | null; // 全局按钮打开时为 null
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export type RowAction<T> = {
  label: string | ((row: T) => string);
  icon: LucideIcon;
  // onClick 和 dialog 二选一
  onClick?: (row: T) => void;
  dialog?: (props: DialogProps<T>) => ReactNode;
  hidden?: boolean;
  more?: boolean;
  destructive?: boolean;
  disabled?: boolean | ((row: T) => boolean);
  // 在下拉菜单中与上一项之间显示分隔线
  separatorBefore?: boolean;
};

export type ToolbarAction<T> = {
  label: string;
  icon: LucideIcon;
  onClick?: () => void;
  dialog?: (props: DialogProps<T>) => ReactNode;
  hidden?: boolean;
  disabled?: boolean;
};

type RowActionsProps<T> = {
  row: T;
  actions: RowAction<T>[];
  onSelect?: (action: RowAction<T>) => void;
};

// 单行的操作按钮
export function RowActions<T>({
  row,
  actions,
  onSelect = (action) => action.onClick?.(row),
}: RowActionsProps<T>) {
  const visible = actions.filter((action) => !action.hidden);
  const inline = visible.filter((action) => !action.more);
  const more = visible.filter((action) => action.more);

  const resolveLabel = (action: RowAction<T>) =>
    typeof action.label === "function" ? action.label(row) : action.label;

  const resolveDisabled = (action: RowAction<T>) =>
    typeof action.disabled === "function"
      ? action.disabled(row)
      : (action.disabled ?? false);

  return (
    <div className="flex items-center gap-1">
      {inline.map((action, index) => (
        <Button
          key={index}
          variant="ghost"
          size="sm"
          disabled={resolveDisabled(action)}
          className={action.destructive ? "text-destructive" : undefined}
          onClick={() => onSelect(action)}
        >
          <action.icon className="size-4" />
          {resolveLabel(action)}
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
            {more.map((action, index) => (
              <Fragment key={index}>
                {action.separatorBefore && index > 0 && (
                  <DropdownMenuSeparator />
                )}

                <DropdownMenuItem
                  variant={action.destructive ? "destructive" : "default"}
                  disabled={resolveDisabled(action)}
                  onClick={() => onSelect(action)}
                >
                  <action.icon className="size-4" />
                  {resolveLabel(action)}
                </DropdownMenuItem>
              </Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

// 创建通用的表格操作列
export function createActionsColumn<T extends RowData>(
  actions: RowAction<T>[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<any, T> {
  return {
    id: "actions",
    header: "操作",
    cell: ({ row }) => <RowActions row={row.original} actions={actions} />,
  };
}
