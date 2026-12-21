"use client";

import { AppForm } from "@/components/form/app-form";

import {
  TextField,
} from "@/components/form/fields/text-field";

import {
  PasswordField,
} from "@/components/form/fields/password-field";

import {
  SelectField,
} from "@/components/form/fields/select-field";

import {
  createUserAction,
  updateUserAction,
} from "../actions";

import {
  createUserSchema,
  editUserFormSchema,
  type CreateUserValues,
  type EditUserFormValues,
} from "../schema";

import { USER_STATUS_LABELS } from "../constants";

// 编辑时回填的用户信息
type UserInfo = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: "active" | "disabled";
};

type UserFormProps = {
  mode: "create" | "edit";
  user?: UserInfo;
  onSuccess: () => void;
  onCancel: () => void;
};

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
  })
);

export function UserForm({
  mode,
  user,
  onSuccess,
  onCancel,
}: UserFormProps) {
  // 新增：沿用第21篇的表单，字段和提交动作都不变
  if (mode === "create") {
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

  // 编辑模式没有选中用户时不渲染
  if (!user) {
    return null;
  }

  return (
    <AppForm<EditUserFormValues>
      schema={editUserFormSchema}
      defaultValues={{
        name: user.name,
        email: user.email,
        phone: user.phone ?? "",
        status: user.status,
      }}
      mode="edit"
      columns={2}
      submitText="保存修改"
      onSubmit={(values) =>
        updateUserAction(user.id, {
          name: values.name,
          phone: values.phone,
          status: values.status,
        })
      }
      onSuccess={onSuccess}
      onCancel={onCancel}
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
    </AppForm>
  );
}