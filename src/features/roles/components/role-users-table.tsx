"use client";

import { useMemo } from "react";

import { Plus } from "lucide-react";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableSearch } from "@/components/data-table/data-table-search";
import { useServerTable } from "@/components/data-table/use-server-table";
import { Button } from "@/components/ui/button";
import { useRowDialog } from "@/hooks/use-row-dialog";

import { useCan } from "@/features/permissions/provider";

import type { RoleMemberListParams } from "../schema";
import type { RoleMemberListRow } from "../types";

import { AddRoleMembersDialog } from "./add-role-members-dialog";
import { createRoleMemberColumns } from "./role-member-columns";
import { RemoveRoleMemberDialog } from "./remove-role-member-dialog";

type RoleUsersTableProps = {
  roleId: string;
  roleName: string;
  rows: RoleMemberListRow[];
  total: number;
  params: RoleMemberListParams;
};

export function RoleUsersTable({
  roleId,
  roleName,
  rows,
  total,
  params,
}: RoleUsersTableProps) {
  const can = useCan();

  // 添加成员弹窗
  const add = useRowDialog<RoleMemberListRow>();

  // 移除成员弹窗
  const remove = useRowDialog<RoleMemberListRow>();

  const showRemove = remove.show;

  // 创建列定义
  const columns = useMemo(
    () =>
      createRoleMemberColumns({
        onRemove: showRemove,

        can,
      }),
    [showRemove, can],
  );

  // 服务端分页与查询参数同步
  const table = useServerTable({
    rows,
    total,
    params,
    columns,
    getRowId: (row) => row.id,
  });

  return (
    <div className="space-y-4">
      <DataTableSearch
        value={params.q}
        placeholder="搜索姓名、邮箱或手机号..."
        actions={
          can("role:assign_users") && (
            <Button onClick={() => add.show()}>
              <Plus />
              添加成员
            </Button>
          )
        }
      />

      <DataTable
        table={table}
        emptyMessage={params.q ? "没有找到匹配的成员" : "该角色暂未分配用户"}
      />

      <DataTablePagination table={table} totalRecords={total} />

      <AddRoleMembersDialog
        roleId={roleId}
        roleName={roleName}
        open={add.open}
        onOpenChange={add.onOpenChange}
      />

      <RemoveRoleMemberDialog
        roleId={roleId}
        member={remove.row}
        open={remove.open}
        onOpenChange={remove.onOpenChange}
      />
    </div>
  );
}
