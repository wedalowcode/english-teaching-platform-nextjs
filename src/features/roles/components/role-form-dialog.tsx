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
import type { RoleListRow } from "../types";
type RoleFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & (
  | {
      mode: "create";
      role?: never;
    }
  | {
      mode: "edit";
      role: RoleListRow;
    }
);

export function RoleFormDialog(
  props: RoleFormDialogProps
) {
  const {
    open,
    onOpenChange,
  } = props;

  const router = useRouter();

  function handleSuccess() {
    toast.success(
      props.mode === "create"
        ? "角色创建成功"
        : "角色更新成功"
    );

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
            {props.mode === "create"
              ? "新增角色"
              : "编辑角色"}
          </DialogTitle>

          <DialogDescription>
            {props.mode === "create"
              ? "填写角色名称、编码和描述信息。"
              : "修改角色名称和描述信息。"}
          </DialogDescription>
        </DialogHeader>

        {props.mode === "create" ? (
          <RoleForm
            key="create"
            mode="create"
            onSuccess={handleSuccess}
            onCancel={() => onOpenChange(false)}
          />
        ) : (
          <RoleForm
            key={props.role.id}
            mode="edit"
            role={props.role}
            onSuccess={handleSuccess}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}