"use client";

import { FormDialog } from "@/components/common/form-dialog";

import { RemoteSelectField } from "@/components/form/fields/remote-select-field";
import { TextField } from "@/components/form/fields/text-field";
import { TextareaField } from "@/components/form/fields/textarea-field";

import {
  searchTrialApplicationCustomersAction,
  createTrialApplicationAction,
} from "@/features/customers/actions";

import {
  createTrialApplicationFromListSchema,
  type CreateTrialApplicationFromListValues,
} from "../schema";

type CreateTrialApplicationDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const DEFAULT_VALUES: CreateTrialApplicationFromListValues = {
  customerId: "",
  studentName: "",
  studentGrade: "",
  preferredTime: "",
  remark: "",
};

export function CreateTrialApplicationDialog({
  open,
  onOpenChange,
}: CreateTrialApplicationDialogProps) {
  return (
    <FormDialog<CreateTrialApplicationFromListValues>
      title="新增试听申请"
      successMessage="试听申请提交成功"
      open={open}
      onOpenChange={onOpenChange}
      mode="create"
      columns={1}
      schema={createTrialApplicationFromListSchema}
      defaultValues={DEFAULT_VALUES}
      submitText="提交申请"
      onSubmit={({ customerId, ...values }) =>
        createTrialApplicationAction(
          customerId,
          values,
        )
      }
    >
      <RemoteSelectField<CreateTrialApplicationFromListValues>
        name="customerId"
        label="选择客户"
        required
        placeholder="请选择本人负责的客户"
        onSearch={(q) =>
          searchTrialApplicationCustomersAction({ q })
        }
      />

      <TextField<CreateTrialApplicationFromListValues>
        name="studentName"
        label="学生姓名"
        required
        placeholder="请输入学生姓名"
      />

      <TextField<CreateTrialApplicationFromListValues>
        name="studentGrade"
        label="学生年级"
        required
        placeholder="例如：小学五年级、初中二年级"
      />

      <TextField<CreateTrialApplicationFromListValues>
        name="preferredTime"
        label="期望试听时间"
        required
        placeholder="例如：周六下午、工作日晚上7点以后"
      />

      <TextareaField<CreateTrialApplicationFromListValues>
        name="remark"
        label="试听要求"
        span={1}
        maxLength={5000}
        placeholder="填写学生英语基础、学习情况或其他试听要求"
      />
    </FormDialog>
  );
}