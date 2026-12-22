"use client";

import { AppForm } from "@/components/form/app-form";

import {
  TextField,
} from "@/components/form/fields/text-field";

import {
  createRoleAction,
} from "../actions";

import {
  createRoleSchema,
  type CreateRoleValues,
} from "../schema";

type RoleFormProps = {
  onSuccess: () => void;
  onCancel: () => void;
};

// 新增角色的默认值
const EMPTY_ROLE: CreateRoleValues = {
  name: "",
  code: "",
  description: "",
};

export function RoleForm({
  onSuccess,
  onCancel,
}: RoleFormProps) {
  return (
    <AppForm<CreateRoleValues>
      schema={createRoleSchema}
      defaultValues={EMPTY_ROLE}
      mode="create"
      columns={1}
      submitText="创建角色"
      onSubmit={createRoleAction}
      onSuccess={onSuccess}
      onCancel={onCancel}
    >
      <TextField<CreateRoleValues>
        name="name"
        label="角色名称"
        placeholder="请输入角色名称"
        required
      />

      <TextField<CreateRoleValues>
        name="code"
        label="角色编码"
        placeholder="例如 sales"
        required
      />

      <TextField<CreateRoleValues>
        name="description"
        label="角色描述"
        placeholder="选填，最多200个字符"
      />
    </AppForm>
  );
}