"use client";

import { FormDialog } from "@/components/common/form-dialog";

import { TextField } from "@/components/form/fields/text-field";

import { TextareaField } from "@/components/form/fields/textarea-field";

import {
  createTrialApplicationAction,
} from "../actions";

import {
  createTrialApplicationSchema,
  type CreateTrialApplicationValues,
} from "../schema";

import type {
  CustomerListRow,
} from "../types";

type TrialApplicationDialogProps = {
  customer: CustomerListRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function TrialApplicationDialog({
  customer,
  open,
  onOpenChange,
}: TrialApplicationDialogProps) {
  // 表单默认值
  const defaultValues: CreateTrialApplicationValues = {
    studentName: "",
    studentGrade: "",
    preferredTime: "",
    remark: "",
  };

  return (
    <FormDialog<CreateTrialApplicationValues>
      title={`为客户「${customer.name}」申请试听`}
      successMessage="试听申请提交成功"
      open={open}
      onOpenChange={onOpenChange}
      mode="create"
      columns={1}
      schema={createTrialApplicationSchema}
      defaultValues={defaultValues}
      submitText="提交申请"
      onSubmit={(values) =>
        createTrialApplicationAction(
          customer.id,
          values,
        )
      }
    >
      <TextField<CreateTrialApplicationValues>
        name="studentName"
        label="学生姓名"
        required
        placeholder="请输入学生姓名"
      />

      <TextField<CreateTrialApplicationValues>
        name="studentGrade"
        label="学生年级"
        required
        placeholder="例如：小学五年级、初中二年级"
      />

      <TextField<CreateTrialApplicationValues>
        name="preferredTime"
        label="期望试听时间"
        required
        placeholder="例如：周六下午、工作日晚上7点以后"
      />

      <TextareaField<CreateTrialApplicationValues>
        name="remark"
        label="试听要求"
        span={1}
        maxLength={5000}
        placeholder="填写学生英语基础、学习情况或其他试听要求"
      />
    </FormDialog>
  );
}