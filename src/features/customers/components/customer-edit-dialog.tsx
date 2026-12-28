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

import { UserSelectField } from "@/features/users/components/user-select-field";

import type {
  CustomerListRow,
} from "../types";

import type {
  UserOption,
} from "@/features/users/types";

import {
  updateCustomerSchema,
  type UpdateCustomerValues,
} from "../schema";

import { isCustomerSource } from "../constants";

import {
  searchCustomerOwnersAction,
  updateCustomerAction,
} from "../actions";

type CustomerEditDialogProps = {
  customer: CustomerListRow | null;
  currentUser: UserOption;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CustomerEditDialog({
  customer,
  currentUser,
  open,
  onOpenChange,
}: CustomerEditDialogProps) {
  if (!customer) {
    return null;
  }

  // 表单默认值
  const defaultValues: UpdateCustomerValues = {
    name: customer.name,
    phone: customer.phone,
    source: isCustomerSource(customer.source)
      ? customer.source
      : "other",
    ownerId: customer.ownerId ?? currentUser.id,
  };

  // 原来的客户负责人
  const initialOwner: UserOption | null =
    customer.ownerId && customer.ownerName
      ? {
          id: customer.ownerId,
          name: customer.ownerName,
          phone: customer.ownerPhone,
        }
      : null;

  function handleSuccess() {
    toast.success("客户修改成功");
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      {open && (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              编辑客户
            </DialogTitle>

            <DialogDescription>
              修改客户基本信息和负责人。
            </DialogDescription>
          </DialogHeader>

          <AppForm<UpdateCustomerValues>
            mode="edit"
            columns={1}
            schema={updateCustomerSchema}
            defaultValues={defaultValues}
            submitText="保存修改"
            onSubmit={(values) =>
              updateCustomerAction(
                customer.id,
                values,
              )
            }
            onSuccess={handleSuccess}
            onCancel={() => onOpenChange(false)}
          >
            <TextField<UpdateCustomerValues>
              name="name"
              label="客户姓名"
              required
              placeholder="请输入客户姓名"
            />

            <TextField<UpdateCustomerValues>
              name="phone"
              label="联系电话"
              type="tel"
              required
              placeholder="请输入联系电话"
            />

            <SelectField<UpdateCustomerValues>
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

            <UserSelectField<UpdateCustomerValues>
              name="ownerId"
              label="客户负责人"
              required
              initialUser={initialOwner}
              onSearch={(q) =>
                searchCustomerOwnersAction(
                  { q },
                  "customer:update",
                )
              }
            />
          </AppForm>
        </DialogContent>
      )}
    </Dialog>
  );
}