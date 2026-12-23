"use client";

import { useMemo, useState } from "react";

import {
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { useTableUrlState } from "@/components/data-table/use-table-url-state";

import { createRoleColumns } from "./role-columns";

import type { RoleListParams } from "../schema";
import type { RoleListRow } from "../types";
import { Plus } from "lucide-react";

import { RoleFormDialog } from "./role-form-dialog";
import { RoleViewDrawer } from "./role-view-drawer";

import { DeleteRoleDialog } from "./delete-role-dialog";

import { useRouter } from "next/navigation";

import { useCan } from "@/features/permissions/provider";
// TanStack Table v9 显式启用分页和排序特性
const features = tableFeatures({
  rowPaginationFeature,
  rowSortingFeature,
});

type RoleTableProps = {
  rows: RoleListRow[];
  total: number;
  params: RoleListParams;
};

export function RoleTable({ rows, total, params }: RoleTableProps) {
  // 搜索框状态
  const [search, setSearch] = useState(params.q);
  const [createOpen, setCreateOpen] = useState(false);

  // 当前正在查看的角色
  const [selectedRole, setSelectedRole] = useState<RoleListRow | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  // 编辑角色弹窗状态
  const [editOpen, setEditOpen] = useState(false);
  // 删除角色弹窗状态
  const [deleteOpen, setDeleteOpen] = useState(false);
  // URL 参数变化时同步搜索框
  const [lastQuery, setLastQuery] = useState(params.q);
  const router = useRouter();
  const can = useCan();
  if (lastQuery !== params.q) {
    setLastQuery(params.q);
    setSearch(params.q);
  }

  const updateUrl = useTableUrlState();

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

  // 当前排序状态
  const sorting: SortingState = [
    {
      id: params.sort,
      desc: params.order === "desc",
    },
  ];

  // 点击查看：记录当前角色并打开抽屉
  const handleView = (role: RoleListRow) => {
    setSelectedRole(role);
    setViewOpen(true);
  };

  // 创建列定义
  const columns = useMemo(
    () =>
      createRoleColumns({
        onView: handleView,

        // 其余操作暂时提示，后续教程逐个实现
        onEdit: (role) => {
          setSelectedRole(role);
          setEditOpen(true);
        },

        onDelete: (role) => {
          setSelectedRole(role);
          setDeleteOpen(true);
        },

        onAssignUsers: (role) => {
          router.push(`/admin/roles/${role.id}/users`);
        },

        onAssignPermissions: (role) => {
          router.push(`/admin/roles/${role.id}/permissions`);
        },

        can,
      }),
    [router, can],
  );

  // 创建表格实例
  const table = useTable({
    features,

    data: rows,
    columns,

    // 服务端分页
    manualPagination: true,

    // 服务端排序
    manualSorting: true,

    // 不允许第三次点击取消排序
    enableSortingRemoval: false,

    // 服务端计算总页数
    pageCount: Math.ceil(total / params.pageSize),

    // 使用角色 ID 作为行标识
    getRowId: (row) => row.id,

    state: {
      pagination,
      sorting,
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

    // 排序变化时更新 URL
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;

      const first = next[0];

      updateUrl(
        {
          sort: first?.id ?? "createdAt",
          order: first?.desc ? "desc" : "asc",
        },
        true,
      );
    },
  });

  return (
    <div className="space-y-4">
      {/* 查询条件 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="搜索角色名称或编码..."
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

      {/* 角色表格 */}
      <DataTable
        table={table}
        emptyMessage="没有找到符合条件的角色"
        toolbar={
          <div className="flex justify-end">
            {can("role:create") && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus />
                新增角色
              </Button>
            )}
          </div>
        }
      />

      <RoleFormDialog
        mode="create"
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
      {selectedRole && (
        <RoleFormDialog
          key={selectedRole.id}
          mode="edit"
          role={selectedRole}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      )}
      <DeleteRoleDialog
        role={selectedRole}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
      <RoleViewDrawer
        role={selectedRole}
        open={viewOpen}
        onOpenChange={setViewOpen}
      />

      {/* 分页 */}
      <DataTablePagination table={table} totalRecords={total} />
    </div>
  );
}
