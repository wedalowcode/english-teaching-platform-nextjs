"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

import {
  FormProvider,
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import { FormActions } from "./form-actions";
import type { ActionResult } from "./types";

// 表单模式
export type FormMode = "create" | "edit" | "read";

// 通过 Context 将表单模式传递给内部字段组件
const FormModeContext = createContext<FormMode>("create");

export function useFormMode() {
  return useContext(FormModeContext);
}

type AppFormProps<T extends FieldValues> = {
  // 输入和输出都是 T，zodResolver 才能推导出与 useForm<T> 匹配的 Resolver
  schema: z.ZodType<T, T>;

  defaultValues: DefaultValues<T>;

  mode?: FormMode;

  columns?: 1 | 2;

  onSubmit: (values: T) => Promise<ActionResult>;

  onSuccess?: (result: ActionResult) => void;

  onCancel?: () => void;

  submitText?: string;

  children: ReactNode;
};

export function AppForm<T extends FieldValues>({
  schema,
  defaultValues,
  mode = "create",
  columns = 1,
  onSubmit,
  onSuccess,
  onCancel,
  submitText = "保存",
  children,
}: AppFormProps<T>) {
  // 初始化 React Hook Form
  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  // 表单整体错误
  const [formError, setFormError] = useState("");

  // 提交表单
  const handleSubmit = form.handleSubmit(async (values) => {
    setFormError("");

    // 清理上一次提交遗留的服务端错误
    form.clearErrors();

    try {
      const result = await onSubmit(values);

      // 服务端校验失败
      if (!result.success) {
        const entries = Object.entries(
          result.fieldErrors ?? {}
        );

        // 将服务端字段错误回填到 RHF
        entries.forEach(([name, message]) => {
          form.setError(name as Path<T>, {
            type: "server",
            message,
          });
        });

        // 没有具体字段错误时，显示表单整体错误
        if (entries.length === 0) {
          setFormError(result.message);
        }

        return;
      }

      onSuccess?.(result);
    } catch (error) {
      console.error("表单提交失败：", error);

      setFormError("提交失败，请稍后重试");
    }
  });

  return (
    <FormProvider {...form}>
      <FormModeContext.Provider value={mode}>
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6"
        >
          <div
            className={
              columns === 2
                ? "grid gap-4 sm:grid-cols-2"
                : "grid gap-4"
            }
          >
            {children}
          </div>

          {formError && (
            <p
              role="alert"
              className="text-sm text-destructive"
            >
              {formError}
            </p>
          )}

          {mode !== "read" && (
            <FormActions
              submitText={submitText}
              onCancel={onCancel}
              submitting={form.formState.isSubmitting}
            />
          )}
        </form>
      </FormModeContext.Provider>
    </FormProvider>
  );
}