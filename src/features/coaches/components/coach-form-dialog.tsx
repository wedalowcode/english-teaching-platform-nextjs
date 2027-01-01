"use client";

import { FormDialog } from "@/components/common/form-dialog";

import { TextField } from "@/components/form/fields/text-field";

import { PasswordField } from "@/components/form/fields/password-field";

import {
  createCoachAction,
} from "../actions";

import {
  createCoachSchema,
  type CreateCoachValues,
} from "../schema";

type CoachFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CoachFormDialog({
  open,
  onOpenChange,
}: CoachFormDialogProps) {
  const defaultValues: CreateCoachValues = {
    name: "",
    phone: "",
    email: "",
    password: "",
    school: "",
  };

  return (
    <FormDialog<CreateCoachValues>
      title="新增教练"
      successMessage="教练创建成功"
      open={open}
      onOpenChange={onOpenChange}
      mode="create"
      columns={1}
      schema={createCoachSchema}
      defaultValues={defaultValues}
      submitText="创建教练"
      onSubmit={(values) => createCoachAction(values)}
    >
      <TextField<CreateCoachValues>
        name="name"
        label="教练姓名"
        required
        placeholder="请输入教练姓名"
      />

      <TextField<CreateCoachValues>
        name="phone"
        label="联系电话"
        type="tel"
        required
        placeholder="请输入手机号"
      />

      <TextField<CreateCoachValues>
        name="school"
        label="所在学校"
        placeholder="请输入学校名称"
      />

      <TextField<CreateCoachValues>
        name="email"
        label="登录邮箱"
        type="email"
        required
        placeholder="请输入登录邮箱"
        autoComplete="email"
      />

      <PasswordField<CreateCoachValues>
        name="password"
        label="初始登录密码"
        required
        placeholder="请设置初始登录密码"
      />
    </FormDialog>
  );
}