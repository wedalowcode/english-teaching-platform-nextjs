"use client";

import {
  AppForm,
} from "@/components/form/app-form";

import {
  TextField,
} from "@/components/form/fields/text-field";

import {
  PasswordField,
} from "@/components/form/fields/password-field";

import {
  createUserAction,
} from "../actions";

import {
  createUserSchema,
  type CreateUserValues,
} from "../schema";

type UserFormProps = {
  onSuccess: () => void;
  onCancel: () => void;
};

const EMPTY_USER: CreateUserValues = {
  name: "",
  phone: "",
  email: "",
  password: "",
};

export function UserForm({
  onSuccess,
  onCancel,
}: UserFormProps) {
  return (
    <AppForm<CreateUserValues>
      schema={createUserSchema}
      defaultValues={EMPTY_USER}
      mode="create"
      columns={2}
      submitText="创建用户"
      onSubmit={createUserAction}
      onSuccess={onSuccess}
      onCancel={onCancel}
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
    </AppForm>
  );
}