"use client";

import { AppForm } from "@/components/form/app-form";
import { TextField } from "@/components/form/fields/text-field";
import { getRoleTypeLabel } from "../constants";
import { viewRoleSchema, type ViewRoleValues } from "../schema";
import type { RoleListRow } from "../types";

interface RoleViewFormProps {
  role: RoleListRow;
}

export function RoleViewForm({ role }: RoleViewFormProps) {
  const defaultValues: ViewRoleValues = {
    name: role.name,
    code: role.code,
    description: role.description || "未设置",
    roleType: getRoleTypeLabel(role.isSystem),
    createdAt: new Date(role.createdAt).toLocaleString("zh-CN", {
      timeZone: "Asia/Shanghai",
    }),
  };

  return (
    <AppForm
      mode="read"
      schema={viewRoleSchema}
      defaultValues={defaultValues}
      onSubmit={async () => ({ success: true })}
    >
      <div className="space-y-4">
        <TextField
          name="name"
          label="角色名称"
        />

        <TextField
          name="code"
          label="角色编码"
        />

        <TextField
          name="description"
          label="角色描述"
        />

        <TextField
          name="roleType"
          label="角色类型"
        />

        <TextField
          name="createdAt"
          label="创建时间"
        />
      </div>
    </AppForm>
  );
}