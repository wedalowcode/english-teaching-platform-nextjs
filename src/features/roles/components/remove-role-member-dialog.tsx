"use client";

import { useState } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";

import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { removeRoleMemberAction } from "../actions";

type RemoveRoleMemberDialogProps = {
  roleId: string;
  member: {
    id: string;
    name: string;
    email: string;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RemoveRoleMemberDialog({
  roleId,
  member,
  open,
  onOpenChange,
}: RemoveRoleMemberDialogProps) {
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleRemove() {
    if (!member || loading) return;

    setLoading(true);

    try {
      const result = await removeRoleMemberAction(roleId, member.id);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      // data 为 false 表示关联已经不存在，不能提示「已移除」
      if (result.data === true) {
        toast.success("成员已移除");
      } else {
        toast.info("该用户已不在当前角色中");
      }

      onOpenChange(false);
      router.refresh();
    } catch (error) {
      // 不拦截 Next.js 内部的 redirect 等异常
      unstable_rethrow(error);

      toast.error("移除成员失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  }

  if (!member) return null;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        // 移除过程中不允许通过 Esc 等方式关闭弹窗
        if (!loading) {
          onOpenChange(next);
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>确认移除成员？</AlertDialogTitle>

          <AlertDialogDescription>
            即将把 {member.name}（{member.email}）从当前角色中移除。
            <br />
            只会删除角色关联记录，不会删除或修改该用户账号。
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>取消</AlertDialogCancel>

          <AlertDialogAction
            disabled={loading}
            onClick={(event) => {
              // 阻止 AlertDialogAction 自动关闭弹窗
              event.preventDefault();

              void handleRemove();
            }}
          >
            {loading ? "移除中..." : "确认移除"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}