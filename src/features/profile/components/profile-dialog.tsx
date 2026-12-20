"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  updateProfileAction,
} from "@/features/profile/actions";

import {
  profileSchema,
  type ProfileFormValues,
} from "@/features/profile/schema";

type ProfileDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  phone: string | null;
};

export function ProfileDialog({
  open,
  onOpenChange,
  name,
  phone,
}: ProfileDialogProps) {
  const router = useRouter();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name,
      phone: phone ?? "",
    },
  });

  // 打开弹窗时同步最新用户信息
  useEffect(() => {
    if (open) {
      form.reset({
        name,
        phone: phone ?? "",
      });
    }
  }, [open, name, phone, form]);

  async function onSubmit(values: ProfileFormValues) {
    const result = await updateProfileAction(values);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("个人资料修改成功");

    onOpenChange(false);

    router.refresh();
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      form.reset({
        name,
        phone: phone ?? "",
      });
    }

    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>个人资料</DialogTitle>

          <DialogDescription>
            修改当前登录用户的基本信息。
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="profile-name">姓名</Label>

            <Input
              id="profile-name"
              {...form.register("name")}
              placeholder="请输入姓名"
            />

            {form.formState.errors.name && (
              <p className="text-sm text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-phone">手机号</Label>

            <Input
              id="profile-phone"
              {...form.register("phone")}
              placeholder="请输入手机号"
            />

            {form.formState.errors.phone && (
              <p className="text-sm text-destructive">
                {form.formState.errors.phone.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              取消
            </Button>

            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting
                ? "保存中..."
                : "保存修改"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}