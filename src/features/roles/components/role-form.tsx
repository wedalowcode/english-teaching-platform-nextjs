"use client";

import { AppForm } from "@/components/form/app-form";

import {
  TextField,
} from "@/components/form/fields/text-field";

import {
  createRoleAction,
  updateRoleAction,
} from "../actions";

import {
  createRoleSchema,
  updateRoleSchema,
  type CreateRoleValues,
  type UpdateRoleValues,
} from "../schema";

import type { RoleListRow } from "../types";

type RoleFormProps = {
  onSuccess: () => void;
  onCancel: () => void;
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

// 新增角色的默认值
const EMPTY_ROLE: CreateRoleValues = {
  name: "",
  code: "",
  description: "",
};

export function RoleForm(props: RoleFormProps) {
  const {
    onSuccess,
    onCancel,
  } = props;

  // 新增模式
  if (props.mode === "create") {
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
          placeholder="例如：teacher"
          description="只能使用小写字母、数字和下划线，必须以小写字母开头；创建后不可修改。"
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

  // 编辑模式
  const role = props.role;

  const defaultValues: UpdateRoleValues = {
    name: role.name,
    description: role.description ?? "",
  };

  return (
    <AppForm<UpdateRoleValues>
      schema={updateRoleSchema}
      defaultValues={defaultValues}
      mode="edit"
      columns={1}
      submitText="保存修改"
      onSubmit={(values) =>
        updateRoleAction(role.id, values)
      }
      onSuccess={onSuccess}
      onCancel={onCancel}
    >
      <TextField<UpdateRoleValues>
        name="name"
        label="角色名称"
        placeholder="请输入角色名称"
        required
      />

      <TextField<UpdateRoleValues>
        name="description"
        label="角色描述"
        placeholder="选填，最多200个字符"
      />

    </AppForm>
  );
}