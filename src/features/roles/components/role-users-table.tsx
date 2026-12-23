"use client";

import { useMemo, useState } from "react";

import { Plus } from "lucide-react";

import {
  rowPaginationFeature,
  tableFeatures,
  useTable,
  type PaginationState,
} from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";

import { createRoleMemberColumns } from "./role-member-columns";
import { AddRoleMembersDialog } from "./add-role-members-dialog";
import { RemoveRoleMemberDialog } from "./remove-role-member-dialog";

import { useCan } from "@/features/permissions/provider";

import type { RoleMemberListParams } from "../schema";
import type { RoleMemberListRow } from "../types";

// 显式启用分页特性
const features = tableFeatures({
  rowPaginationFeature,
});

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
  // 搜索框状态
  const [search, setSearch] = useState(params.q);

  // 添加成员弹窗
  const [addOpen, setAddOpen] = useState(false);

  // 待移除的成员
  const [selectedMember, setSelectedMember] =
    useState<RoleMemberListRow | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);

  // URL 参数变化时同步搜索框
  const [lastQuery, setLastQuery] = useState(params.q);

  if (lastQuery !== params.q) {
    setLastQuery(params.q);
    setSearch(params.q);
  }

  const updateUrl = useTableUrlState();

  const can = useCan();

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

  // 创建列定义
  const columns = useMemo(
    () =>
      createRoleMemberColumns({
        onRemove: (member) => {
          setSelectedMember(member);
          setRemoveOpen(true);
        },

        can,
      }),
    [can],
  );

  // 创建表格实例
  const table = useTable({
    features,

    data: rows,
    columns,

    // 服务端分页
    manualPagination: true,

    // 服务端计算总页数
    pageCount: Math.ceil(total / params.pageSize),

    // 使用用户 ID 作为行标识
    getRowId: (row) => row.id,

    state: {
      pagination,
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
  });

  return (
    <div className="space-y-4">
      {/* 搜索条件 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="搜索姓名、邮箱或手机号..."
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

      {/* 成员列表 */}
      <DataTable
        table={table}
        emptyMessage={
          params.q ? "没有找到匹配的成员" : "该角色暂未分配用户"
        }
        toolbar={
          <div className="flex justify-end">
            {can("role:assign_users") && (
              <Button onClick={() => setAddOpen(true)}>
                <Plus />
                添加成员
              </Button>
            )}
          </div>
        }
      />

      {/* 分页 */}
      <DataTablePagination table={table} totalRecords={total} />

      {/* 添加成员 */}
      <AddRoleMembersDialog
        roleId={roleId}
        roleName={roleName}
        open={addOpen}
        onOpenChange={setAddOpen}
      />

      {/* 移除成员 */}
      <RemoveRoleMemberDialog
        roleId={roleId}
        member={selectedMember}
        open={removeOpen}
        onOpenChange={setRemoveOpen}
      />
    </div>
  );
}