"use client";

import { AppForm } from "@/components/form/app-form";
import { TextField } from "@/components/form/fields/text-field";
import { SelectField } from "@/components/form/fields/select-field";
import { viewUserSchema } from "../schema";
import { USER_STATUS_LABELS } from "../constants";

type UserViewFormProps = {
  user: {
    name: string;
    email: string;
    phone: string | null;
    status: keyof typeof USER_STATUS_LABELS;
  };
};

const statusOptions = Object.entries(USER_STATUS_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  })
);

export function UserViewForm({ user }: UserViewFormProps) {
  return (
    <AppForm
      mode="read"
      schema={viewUserSchema}
      defaultValues={{
        name: user.name,
        email: user.email,
        phone: user.phone ?? "",
        status: user.status,
      }}
      onSubmit={async () => ({ success: true })}
    >
      <TextField name="name" label="姓名" />
      <TextField name="email" label="邮箱" />
      <TextField name="phone" label="手机号" />

      <SelectField
        name="status"
        label="账号状态"
        options={statusOptions}
      />
    </AppForm>
  );
}