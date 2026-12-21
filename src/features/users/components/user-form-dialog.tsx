"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { UserForm } from "./user-form";

import type { UserListRow } from "../types";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type UserFormDialogProps = {
  mode: "create" | "edit";
  user?: UserListRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UserFormDialog({
  mode,
  user,
  open,
  onOpenChange,
}: UserFormDialogProps) {
  const router = useRouter();

  const isEdit = mode === "edit";

  // 新增模式不需要选中用户，编辑模式必须有一个操作对象
  if (isEdit && !user) return null;

  function handleSuccess() {
    toast.success(
      isEdit ? "用户资料已更新" : "用户创建成功"
    );

    onOpenChange(false);

    // 重新获取服务端用户列表
    router.refresh();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "修改用户" : "新增用户"}
          </DialogTitle>

          <DialogDescription>
            {isEdit
              ? "修改用户基本资料和账号状态，登录邮箱不可修改。"
              : "填写用户基本信息和初始登录密码。"}
          </DialogDescription>
        </DialogHeader>

        <UserForm
          key={isEdit ? user?.id : "create"}
          mode={mode}
          user={user ?? undefined}
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}