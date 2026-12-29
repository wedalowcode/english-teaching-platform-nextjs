"use client";

import { useRouter } from "next/navigation";

import { FormDialog } from "@/components/common/form-dialog";
import { PasswordField } from "@/components/form/fields/password-field";

import { resetUserPasswordAction } from "../actions";

import {
  resetUserPasswordSchema,
  type ResetUserPasswordValues,
} from "../schema";

type ResetPasswordDialogProps = {
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ResetPasswordDialog({
  userId,
  open,
  onOpenChange,
}: ResetPasswordDialogProps) {
  const router = useRouter();

  if (!userId) return null;

  return (
    <FormDialog<ResetUserPasswordValues>
      title="重置密码"
      successMessage="密码已重置"
      open={open}
      onOpenChange={onOpenChange}
      mode="create"
      schema={resetUserPasswordSchema}
      defaultValues={{
        password: "",
        confirmPassword: "",
      }}
      submitText="确认重置"
      onSubmit={async (values) => {
        const result = await resetUserPasswordAction(userId, values);

        if (result.success) {
          router.refresh();
        }

        return result;
      }}
    >
      <PasswordField
        name="password"
        label="新密码"
        autoComplete="new-password"
        required
      />

      <PasswordField
        name="confirmPassword"
        label="确认新密码"
        autoComplete="new-password"
        required
      />
    </FormDialog>
  );
}
