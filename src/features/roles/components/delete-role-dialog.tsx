"use client";

import { useState } from "react";

import {
  unstable_rethrow,
  useRouter,
} from "next/navigation";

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

import { deleteRoleAction } from "../actions";

type DeleteRoleDialogProps = {
  role: {
    id: string;
    name: string;
    code: string;
    description: string | null;
  } | null;

  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function DeleteRoleDialog({
  role,
  open,
  onOpenChange,
}: DeleteRoleDialogProps) {
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleDelete() {
    if (!role || loading) return;

    setLoading(true);

    try {
      // 调用服务端删除操作
      const result = await deleteRoleAction(role.id);

      // 服务端返回失败
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      // 删除成功
      toast.success(result.message ?? "角色已删除");

      // 关闭弹窗
      onOpenChange(false);

      // 刷新服务端数据
      router.refresh();
    } catch (error) {
      // 不拦截 Next.js 内部的 redirect 等异常
      unstable_rethrow(error);

      // 网络中断或其他未预期异常
      toast.error("删除失败，请稍后重试");
    } finally {
      // 无论成功还是失败，都恢复按钮状态
      setLoading(false);
    }
  }

  if (!role) return null;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        // 删除过程中不允许通过 Esc 等方式关闭弹窗
        if (!loading) {
          onOpenChange(next);
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            确认删除角色？
          </AlertDialogTitle>

          <AlertDialogDescription>
            即将删除角色 {role.name}（{role.code}）。

            {role.description && (
              <>
                <br />
                角色描述：{role.description}
              </>
            )}

            <br />
            此操作不可恢复，请确认后再继续。
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>
            取消
          </AlertDialogCancel>

          <AlertDialogAction
            disabled={loading}
            onClick={(event) => {
              // 阻止 AlertDialogAction 自动关闭弹窗
              event.preventDefault();

              void handleDelete();
            }}
          >
            {loading ? "删除中..." : "确认删除"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}