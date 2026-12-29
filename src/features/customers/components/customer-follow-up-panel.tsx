"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppForm } from "@/components/form/app-form";
import { DateTimeField } from "@/components/form/fields/date-time-field";
import { SelectField } from "@/components/form/fields/select-field";
import { TextareaField } from "@/components/form/fields/textarea-field";
import { formatDateTime } from "@/lib/format-date";

import { createCustomerFollowUpAction, listCustomerFollowUpsAction } from "../actions";
import { CUSTOMER_FOLLOW_UP_METHOD_LABELS } from "../constants";
import { customerFollowUpFormSchema, type CreateCustomerFollowUpValues } from "../schema";
import type { CustomerFollowUpListRow } from "../types";

type Props = {
  customerId: string;
  open: boolean;
  canFollow: boolean;
  onSaved?: () => void;
};

const methodOptions = Object.entries(CUSTOMER_FOLLOW_UP_METHOD_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export function CustomerFollowUpPanel({ customerId, open, canFollow, onSaved }: Props) {
  const [rows, setRows] = useState<CustomerFollowUpListRow[] | null>(null);
  const [error, setError] = useState("");
  // 保存成功后加 1：重新查询，同时重置表单
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    listCustomerFollowUpsAction(customerId)
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setRows(result.data ?? []);
          setError("");
        } else {
          setError(result.message);
        }
      })
      .catch(() => {
        if (!cancelled) setError("获取跟进记录失败，请稍后重试");
      });

    return () => {
      cancelled = true;
    };
  }, [customerId, open, version]);

  return (
    <section className="space-y-4 px-4 py-5">
      <h3 className="font-medium">跟进记录</h3>

      {canFollow && (
        <AppForm<CreateCustomerFollowUpValues>
          key={version}
          mode="create"
          columns={2}
          schema={customerFollowUpFormSchema}
          defaultValues={{ method: "phone", content: "", nextFollowAt: "" }}
          submitText="保存跟进"
          onSubmit={(values) =>
            createCustomerFollowUpAction(customerId, {
              ...values,
              // 在浏览器端转成带时区的 ISO 时间
              nextFollowAt: values.nextFollowAt
                ? new Date(values.nextFollowAt).toISOString()
                : "",
            })
          }
          onSuccess={() => {
            toast.success("跟进记录添加成功");
            setVersion((v) => v + 1);
            onSaved?.();
          }}
        >
          <SelectField<CreateCustomerFollowUpValues>
            name="method"
            label="跟进方式"
            required
            options={methodOptions}
          />
          <DateTimeField<CreateCustomerFollowUpValues>
            name="nextFollowAt"
            label="下次跟进"
          />
          <TextareaField<CreateCustomerFollowUpValues>
            name="content"
            label="跟进内容"
            required
            span={2}
            maxLength={5000}
            placeholder="记录本次沟通内容"
          />
        </AppForm>
      )}

      {error ? (
        <p role="alert" className="text-sm text-destructive">{error}</p>
      ) : rows === null ? (
        <p className="text-sm text-muted-foreground">正在加载...</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">暂无跟进记录</p>
      ) : (
        <ol className="space-y-4 border-l pl-4">
          {rows.map((row) => (
            <li key={row.id} className="space-y-1 text-sm">
              <p className="text-muted-foreground">
                {formatDateTime(row.createdAt)} ·{" "}
                {CUSTOMER_FOLLOW_UP_METHOD_LABELS[
                  row.method as keyof typeof CUSTOMER_FOLLOW_UP_METHOD_LABELS
                ] ?? row.method}{" "}
                · {row.createdByName}
              </p>
              <p className="whitespace-pre-wrap">{row.content}</p>
              {row.nextFollowAt && (
                <p className="text-xs text-muted-foreground">
                  下次跟进：{formatDateTime(row.nextFollowAt)}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}