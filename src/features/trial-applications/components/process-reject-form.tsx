"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { AppForm } from "@/components/form/app-form";
import { TextareaField } from "@/components/form/fields/textarea-field";

import { rejectTrialApplicationAction } from "../actions";

import {
  rejectTrialApplicationSchema,
  type RejectTrialApplicationValues,
} from "../schema";

type ProcessRejectFormProps = {
  applicationId: string;
  onCancel: () => void;
  onSuccess: () => void;
};

// 无法安排试听的原因表单
export function ProcessRejectForm({
  applicationId,
  onCancel,
  onSuccess,
}: ProcessRejectFormProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>无法安排试听</CardTitle>
        <CardDescription>
          填写原因后提交，申请将标记为无法安排。
        </CardDescription>
      </CardHeader>

      <CardContent>
        <AppForm<RejectTrialApplicationValues>
          schema={rejectTrialApplicationSchema}
          defaultValues={{ reason: "" }}
          onSubmit={(values) =>
            rejectTrialApplicationAction(applicationId, values)
          }
          onSuccess={onSuccess}
          onCancel={onCancel}
          cancelText="返回办理"
          submitText="确认无法安排"
        >
          <TextareaField<RejectTrialApplicationValues>
            name="reason"
            label="无法安排原因"
            required
            placeholder="例如：当前时间无法匹配教练，家长暂时无法确定试听时间等"
          />
        </AppForm>
      </CardContent>
    </Card>
  );
}
