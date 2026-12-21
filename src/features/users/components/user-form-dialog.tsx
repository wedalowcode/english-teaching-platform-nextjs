"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { UserForm } from "./user-form";

type UserFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UserFormDialog({
  open,
  onOpenChange,
}: UserFormDialogProps) {
  const router = useRouter();

  function handleSuccess() {
    toast.success("用户创建成功");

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
            新增用户
          </DialogTitle>

          <DialogDescription>
            填写用户基本信息和初始登录密码。
          </DialogDescription>
        </DialogHeader>

        <UserForm
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}