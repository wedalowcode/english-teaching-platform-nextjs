"use client";

import { useEffect, useState } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  addRoleMembersAction,
  listSelectableUsersAction,
} from "../actions";

import type { RoleSelectableUserRow } from "../types";

// 一次最多选择的用户数量
const MAX_SELECTED = 200;

// 候选列表每页数量
const PAGE_SIZE = 10;

type AddRoleMembersDialogProps = {
  roleId: string;
  roleName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AddRoleMembersDialog({
  roleId,
  roleName,
  open,
  onOpenChange,
}: AddRoleMembersDialogProps) {
  // 搜索框输入值
  const [search, setSearch] = useState("");
  // 已经生效的搜索条件
  const [query, setQuery] = useState("");
  // 当前页码
  const [page, setPage] = useState(1);
  // 候选用户
  const [rows, setRows] = useState<RoleSelectableUserRow[]>([]);
  const [total, setTotal] = useState(0);
  // 首次打开先展示加载状态，避免闪一下「没有可添加的用户」
  const [loading, setLoading] = useState(true);
  // 已选择的用户，用字典保存，跨页选择不会丢失
  const [selected, setSelected] = useState<
    Record<string, RoleSelectableUserRow>
  >({});
  // 提交状态
  const [submitting, setSubmitting] = useState(false);

  // 记录上一次的打开状态，用于在打开时重置表单
  const [wasOpen, setWasOpen] = useState(open);

  // 每次重新打开都恢复到初始状态
  if (wasOpen !== open) {
    setWasOpen(open);

    if (open) {
      setSearch("");
      setQuery("");
      setPage(1);
      setRows([]);
      setTotal(0);
      setLoading(true);
      setSelected({});
    }
  }

  const router = useRouter();

  const selectedCount = Object.keys(selected).length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // 当前页是否已全选
  const allSelectedOnPage =
    rows.length > 0 && rows.every((row) => Boolean(selected[row.id]));

  // 打开弹窗、翻页、搜索条件变化时重新查询候选用户
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadUsers() {
      setLoading(true);

      const result = await listSelectableUsersAction(roleId, {
        page,
        pageSize: PAGE_SIZE,
        q: query,
      });

      // 请求返回时已经切页或关闭弹窗，丢弃这次结果
      if (cancelled) return;

      if (!result.success) {
        toast.error(result.message);
      } else if (result.data) {
        setRows(result.data.rows);
        setTotal(result.data.total);
      } else {
        toast.error("候选用户加载失败，请稍后重试");
      }

      setLoading(false);
    }

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [open, roleId, page, query]);

  // 关闭过程中不打断提交
  function handleOpenChange(next: boolean) {
    if (submitting) return;

    onOpenChange(next);
  }

  // 切换单个用户的选中状态
  function toggleUser(user: RoleSelectableUserRow) {
    setSelected((current) => {
      if (current[user.id]) {
        const next = { ...current };
        delete next[user.id];
        return next;
      }

      return {
        ...current,
        [user.id]: user,
      };
    });
  }

  // 点击复选框：先判断上限，再更新状态
  function handleToggleUser(user: RoleSelectableUserRow) {
    if (!selected[user.id] && selectedCount >= MAX_SELECTED) {
      toast.error(`一次最多选择 ${MAX_SELECTED} 名用户`);
      return;
    }

    toggleUser(user);
  }

  // 全选 / 取消全选当前页
  function handleToggleAll() {
    if (allSelectedOnPage) {
      setSelected((current) => {
        const next = { ...current };
        rows.forEach((row) => {
          delete next[row.id];
        });
        return next;
      });
      return;
    }

    const unselected = rows.filter((row) => !selected[row.id]);

    if (selectedCount + unselected.length > MAX_SELECTED) {
      toast.error(`一次最多选择 ${MAX_SELECTED} 名用户`);
      return;
    }

    setSelected((current) => {
      const next = { ...current };
      unselected.forEach((row) => {
        next[row.id] = row;
      });
      return next;
    });
  }

  // 提交添加成员
  async function handleSubmit() {
    if (selectedCount === 0 || submitting) return;

    setSubmitting(true);

    try {
      const result = await addRoleMembersAction(roleId, {
        userIds: Object.keys(selected),
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message ?? "成员添加成功");

      onOpenChange(false);
      router.refresh();
    } catch (error) {
      // 不拦截 Next.js 内部的 redirect 等异常
      unstable_rethrow(error);

      toast.error("添加成员失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>为「{roleName}」添加成员</DialogTitle>

          <DialogDescription>
            勾选左侧用户加入角色，已选择 {selectedCount} / {MAX_SELECTED} 名
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 sm:flex-row">
          {/* 左侧：候选用户 */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex items-center gap-2">
              <Input
                placeholder="搜索姓名、邮箱或手机号..."
                value={search}
                maxLength={100}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    setPage(1);
                    setQuery(search.trim());
                  }
                }}
              />

              <Button
                variant="outline"
                onClick={() => {
                  setPage(1);
                  setQuery(search.trim());
                }}
              >
                搜索
              </Button>
            </div>

            <div className="max-h-[50vh] overflow-y-auto rounded-md border">
              {loading ? (
                <p className="p-4 text-sm text-muted-foreground">加载中...</p>
              ) : rows.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  {query ? "没有找到匹配的用户" : "没有可添加的用户"}
                </p>
              ) : (
                <ul className="divide-y">
                  <li className="flex items-center gap-2 px-3 py-2">
                    <input
                      type="checkbox"
                      checked={allSelectedOnPage}
                      onChange={handleToggleAll}
                      aria-label="全选当前页"
                    />

                    <span className="text-sm font-medium">全选当前页</span>
                  </li>

                  {rows.map((user) => (
                    <li
                      key={user.id}
                      className="flex items-center gap-2 px-3 py-2"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(selected[user.id])}
                        onChange={() => handleToggleUser(user)}
                        aria-label={`选择 ${user.name}`}
                      />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {user.name}
                        </p>

                        <p className="truncate text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                第 {page} / {totalPages} 页，共 {total} 人
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  上一页
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                >
                  下一页
                </Button>
              </div>
            </div>
          </div>

          {/* 右侧：已选用户 */}
          <div className="flex w-full flex-col gap-2 sm:w-64">
            <p className="text-sm font-medium">已选择 {selectedCount} 人</p>

            <div className="max-h-[50vh] flex-1 space-y-2 overflow-y-auto rounded-md border p-2">
              {selectedCount === 0 ? (
                <p className="text-sm text-muted-foreground">还没有选择用户</p>
              ) : (
                Object.values(selected).map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate text-sm">{user.name}</span>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleUser(user)}
                    >
                      移除
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>

          <Button
            disabled={submitting || selectedCount === 0}
            onClick={() => void handleSubmit()}
          >
            {submitting ? "添加中..." : `添加 ${selectedCount} 名成员`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}