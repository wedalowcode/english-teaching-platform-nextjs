"use client";

import { useRouter } from "next/navigation";

import { FormDialog } from "@/components/common/form-dialog";
import { PasswordField } from "@/components/form/fields/password-field";
import { SelectField } from "@/components/form/fields/select-field";
import { TextField } from "@/components/form/fields/text-field";

import { createUserAction, updateUserAction } from "../actions";

import { USER_STATUS_LABELS } from "../constants";

import {
  createUserSchema,
  editUserFormSchema,
  type CreateUserValues,
  type EditUserFormValues,
} from "../schema";

import type { UserListRow } from "../types";

const EMPTY_USER: CreateUserValues = {
  name: "",
  phone: "",
  email: "",
  password: "",
};

const statusOptions = Object.entries(USER_STATUS_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

type UserFormDialogProps = {
  // null 表示新增，传入行数据表示编辑
  user: UserListRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UserFormDialog({
  user,
  open,
  onOpenChange,
}: UserFormDialogProps) {
  const router = useRouter();

  // 新增模式
  if (!user) {
    return (
      <FormDialog<CreateUserValues>
        title="新增用户"
        successMessage="用户创建成功"
        open={open}
        onOpenChange={onOpenChange}
        mode="create"
        columns={2}
        schema={createUserSchema}
        defaultValues={EMPTY_USER}
        submitText="创建用户"
        onSubmit={async (values) => {
          const result = await createUserAction(values);

          if (result.success) {
            router.refresh();
          }

          return result;
        }}
      >
        <TextField<CreateUserValues>
          name="name"
          label="姓名"
          placeholder="请输入用户姓名"
          required
        />

        <TextField<CreateUserValues>
          name="phone"
          label="手机号"
          placeholder="请输入手机号"
        />

        <TextField<CreateUserValues>
          name="email"
          label="登录邮箱"
          type="email"
          placeholder="请输入登录邮箱"
          autoComplete="off"
          required
          span={2}
        />

        <PasswordField<CreateUserValues>
          name="password"
          label="初始密码"
          placeholder="请输入初始密码"
          autoComplete="new-password"
          required
          span={2}
        />
      </FormDialog>
    );
  }

  // 编辑模式
  return (
    <FormDialog<EditUserFormValues>
      title="修改用户"
      successMessage="用户资料已更新"
      open={open}
      onOpenChange={onOpenChange}
      mode="edit"
      columns={2}
      schema={editUserFormSchema}
      defaultValues={{
        name: user.name,
        email: user.email,
        phone: user.phone ?? "",
        status: user.status,
      }}
      submitText="保存修改"
      onSubmit={async (values) => {
        const result = await updateUserAction(user.id, {
          name: values.name,
          phone: values.phone,
          status: values.status,
        });

        if (result.success) {
          router.refresh();
        }

        return result;
      }}
    >
      <TextField<EditUserFormValues>
        name="name"
        label="姓名"
        placeholder="请输入用户姓名"
        required
      />

      <TextField<EditUserFormValues>
        name="phone"
        label="手机号"
        placeholder="请输入手机号"
      />

      <TextField<EditUserFormValues>
        name="email"
        label="登录邮箱"
        type="email"
        readOnlyInEdit
        span={2}
      />

      <SelectField<EditUserFormValues>
        name="status"
        label="账号状态"
        options={statusOptions}
      />
    </FormDialog>
  );
}
