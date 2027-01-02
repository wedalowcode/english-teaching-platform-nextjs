"use client";

import { FormDialog } from "@/components/common/form-dialog";
import { RemoteSelectField } from "@/components/form/fields/remote-select-field";
import { SelectField } from "@/components/form/fields/select-field";
import { TextField } from "@/components/form/fields/text-field";

import {
  createCustomerAction,
  searchCustomerOwnersAction,
  updateCustomerAction,
} from "../actions";

import {
  CUSTOMER_SOURCE_LABELS,
  isCustomerSource,
} from "../constants";

import {
  createCustomerSchema,
  type CreateCustomerValues,
} from "../schema";

import type {
  CustomerListRow,
  CustomerOwnerOption,
} from "../types";

const sourceOptions = Object.entries(CUSTOMER_SOURCE_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

type CustomerFormDialogProps = {
  customer: CustomerListRow | null;
  currentUser: CustomerOwnerOption;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CustomerFormDialog({
  customer,
  currentUser,
  open,
  onOpenChange,
}: CustomerFormDialogProps) {
  const isEdit = customer !== null;

  // 新增和编辑共用同一套字段与校验，默认值根据是否存在客户区分
  const defaultValues: CreateCustomerValues = {
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    source:
      customer && isCustomerSource(customer.source)
        ? customer.source
        : "other",
    ownerId: customer ? (customer.ownerId ?? "") : currentUser.id,
  };

  // 编辑时回显原负责人，新增时回显当前登录用户
  const initialOption: CustomerOwnerOption | null = customer
    ? customer.ownerId && customer.ownerName
      ? {
          id: customer.ownerId,
          name: customer.ownerName,
          phone: customer.ownerPhone,
        }
      : null
    : currentUser;

  return (
    <FormDialog<CreateCustomerValues>
      title={isEdit ? "编辑客户" : "新增客户"}
      successMessage={isEdit ? "客户修改成功" : "客户创建成功"}
      open={open}
      onOpenChange={onOpenChange}
      mode={isEdit ? "edit" : "create"}
      columns={1}
      schema={createCustomerSchema}
      defaultValues={defaultValues}
      submitText={isEdit ? "保存修改" : "创建客户"}
      onSubmit={(values) =>
        customer
          ? updateCustomerAction(customer.id, values)
          : createCustomerAction(values)
      }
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
        options={sourceOptions}
      />

      <RemoteSelectField<CreateCustomerValues>
        name="ownerId"
        label="客户负责人"
        required
        placeholder="请选择人员"
        initialOption={initialOption}
        onSearch={(q) =>
          searchCustomerOwnersAction(
            { q },
            isEdit ? "customer:update" : "customer:create",
          )
        }
      />
    </FormDialog>
  );
}
