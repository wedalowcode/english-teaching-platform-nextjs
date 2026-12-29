"use client";

import { useRouter } from "next/navigation";

import { FormDialog } from "@/components/common/form-dialog";
import { TextField } from "@/components/form/fields/text-field";

import { createRoleAction, updateRoleAction } from "../actions";

import {
  createRoleSchema,
  updateRoleSchema,
  type CreateRoleValues,
  type UpdateRoleValues,
} from "../schema";

import type { RoleListRow } from "../types";

// 新增角色的默认值
const EMPTY_ROLE: CreateRoleValues = {
  name: "",
  code: "",
  description: "",
};

type RoleFormDialogProps = {
  // null 表示新增，传入行数据表示编辑
  role: RoleListRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RoleFormDialog({
  role,
  open,
  onOpenChange,
}: RoleFormDialogProps) {
  const router = useRouter();

  // 新增模式
  if (!role) {
    return (
      <FormDialog<CreateRoleValues>
        title="新增角色"
        successMessage="角色创建成功"
        open={open}
        onOpenChange={onOpenChange}
        mode="create"
        columns={1}
        schema={createRoleSchema}
        defaultValues={EMPTY_ROLE}
        submitText="创建角色"
        onSubmit={async (values) => {
          const result = await createRoleAction(values);

          if (result.success) {
            router.refresh();
          }

          return result;
        }}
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
      </FormDialog>
    );
  }

  // 编辑模式
  return (
    <FormDialog<UpdateRoleValues>
      title="编辑角色"
      successMessage="角色更新成功"
      open={open}
      onOpenChange={onOpenChange}
      mode="edit"
      columns={1}
      schema={updateRoleSchema}
      defaultValues={{
        name: role.name,
        description: role.description ?? "",
      }}
      submitText="保存修改"
      onSubmit={async (values) => {
        const result = await updateRoleAction(role.id, values);

        if (result.success) {
          router.refresh();
        }

        return result;
      }}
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
    </FormDialog>
  );
}
