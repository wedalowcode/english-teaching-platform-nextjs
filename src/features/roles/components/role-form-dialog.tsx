"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { RoleForm } from "./role-form";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type RoleFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RoleFormDialog({
  open,
  onOpenChange,
}: RoleFormDialogProps) {
  const router = useRouter();

  function handleSuccess() {
    toast.success("角色创建成功");

    // 关闭弹窗
    onOpenChange(false);

    // 重新获取服务端角色列表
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
            新增角色
          </DialogTitle>

          <DialogDescription>
            填写角色名称、编码和描述信息。
          </DialogDescription>
        </DialogHeader>

        <RoleForm
          onSuccess={handleSuccess}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}