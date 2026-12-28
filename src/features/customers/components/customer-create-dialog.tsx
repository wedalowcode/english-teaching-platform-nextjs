"use client";

import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { AppForm } from "@/components/form/app-form";

import { TextField } from "@/components/form/fields/text-field";

import { SelectField } from "@/components/form/fields/select-field";

import type { CustomerOwnerOption } from "../types";

import { createCustomerSchema, type CreateCustomerValues } from "../schema";

import { createCustomerAction } from "../actions";

import { UserSelectField } from "@/features/users/components/user-select-field";

import { searchCustomerOwnersAction } from "../actions";
type CustomerCreateDialogProps = {
  currentUser: CustomerOwnerOption;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CustomerCreateDialog({
  currentUser,
  open,
  onOpenChange,
}: CustomerCreateDialogProps) {
  // 表单默认值
  const defaultValues: CreateCustomerValues = {
    name: "",
    phone: "",
    source: "other",
    ownerId: currentUser.id,
  };

  function handleSuccess() {
    toast.success("客户创建成功");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>新增客户</DialogTitle>

            <DialogDescription>
              填写客户基本信息，并指定负责人员。
            </DialogDescription>
          </DialogHeader>

          <AppForm<CreateCustomerValues>
            mode="create"
            columns={1}
            schema={createCustomerSchema}
            defaultValues={defaultValues}
            submitText="创建客户"
            onSubmit={createCustomerAction}
            onSuccess={handleSuccess}
            onCancel={() => onOpenChange(false)}
          >
            <TextField<CreateCustomerValues>
              name="name"
              label="客户姓名"
              required
              placeholder="请输入客户姓名"
            />

            <TextField<CreateCustomerValues>
              name="phone"
              label="联系电话"
              type="tel"
              required
              placeholder="请输入联系电话"
            />

            <SelectField<CreateCustomerValues>
              name="source"
              label="客户来源"
              required
              options={[
                {
                  value: "douyin",
                  label: "抖音",
                },
                {
                  value: "wechat_video",
                  label: "视频号",
                },
                {
                  value: "referral",
                  label: "转介绍",
                },
                {
                  value: "other",
                  label: "其他",
                },
              ]}
            />

            <UserSelectField<CreateCustomerValues>
              name="ownerId"
              label="客户负责人"
              required
              initialUser={currentUser}
              onSearch={(q) =>
                searchCustomerOwnersAction({ q }, "customer:create")
              }
            />
          </AppForm>
        </DialogContent>
      )}
    </Dialog>
  );
}
