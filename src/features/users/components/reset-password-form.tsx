"use client";

import { AppForm } from "@/components/form/app-form";
import { PasswordField } from "@/components/form/fields/password-field";
import { resetUserPasswordSchema } from "../schema";
import { resetUserPasswordAction } from "../actions";

type ResetPasswordFormProps = {
  userId: string;
  onSuccess: (message: string) => void;
  onCancel: () => void;
};

export function ResetPasswordForm({
  userId,
  onSuccess,
  onCancel,
}: ResetPasswordFormProps) {
  return (
    <AppForm
      // 当前 AppForm 没有 reset 专用模式，
      // create 模式在这里仅表示字段可编辑并显示提交操作。
      mode="create"
      schema={resetUserPasswordSchema}
      defaultValues={{
        password: "",
        confirmPassword: "",
      }}
      onSubmit={async (values) => {
        return resetUserPasswordAction(userId, values);
      }}
      onSuccess={(result) => {
        onSuccess(result.message ?? "密码已重置");
      }}
      onCancel={onCancel}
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
    </AppForm>
  );
}