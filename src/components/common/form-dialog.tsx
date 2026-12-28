"use client";

import type { ComponentProps } from "react";
import type { FieldValues } from "react-hook-form";
import { toast } from "sonner";

import { AppForm } from "@/components/form/app-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type FormDialogProps<T extends FieldValues> = Omit<
  ComponentProps<typeof AppForm<T>>,
  "onCancel" | "onSuccess"
> & {
  title: string;
  successMessage: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// 通用的表单弹窗外壳：统一处理弹窗开关、取消和成功提示
export function FormDialog<T extends FieldValues>({
  title,
  successMessage,
  open,
  onOpenChange,
  ...formProps
}: FormDialogProps<T>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>

          <AppForm<T>
            {...(formProps as ComponentProps<typeof AppForm<T>>)}
            onCancel={() => onOpenChange(false)}
            onSuccess={() => {
              toast.success(successMessage);
              onOpenChange(false);
            }}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}
