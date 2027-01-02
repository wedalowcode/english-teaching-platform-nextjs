"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { AppForm } from "@/components/form/app-form";
import { SelectField } from "@/components/form/fields/select-field";
import { TextField } from "@/components/form/fields/text-field";
import { TextareaField } from "@/components/form/fields/textarea-field";

import {
  createStudentForTrialApplicationAction,
  linkTrialApplicationStudentAction,
} from "../actions";

import {
  createStudentForTrialSchema,
  linkTrialStudentSchema,
  type CreateStudentForTrialValues,
  type LinkTrialStudentValues,
} from "../schema";

import type { TrialStudentOption } from "../types";

type ProcessStudentStepProps = {
  applicationId: string;
  studentName: string;
  studentGrade: string;
  students: TrialStudentOption[];
  onBack: () => void;
  onCompleted: () => Promise<void>;
};

// 办理第二步：创建或关联学生档案
export function ProcessStudentStep({
  applicationId,
  studentName,
  studentGrade,
  students,
  onBack,
  onCompleted,
}: ProcessStudentStepProps) {
  const [mode, setMode] = useState<"existing" | "new">("new");

  return (
    <Card>
      <CardHeader>
        <CardTitle>建立学生档案</CardTitle>
        <CardDescription>
          选择当前客户已有学生，或者创建新的学生档案。
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === "existing" ? "default" : "outline"}
            disabled={students.length === 0}
            onClick={() => setMode("existing")}
          >
            选择已有学生
          </Button>

          <Button
            type="button"
            size="sm"
            variant={mode === "new" ? "default" : "outline"}
            onClick={() => setMode("new")}
          >
            创建新学生
          </Button>
        </div>

        {mode === "existing" && (
          <AppForm<LinkTrialStudentValues>
            schema={linkTrialStudentSchema}
            defaultValues={{ studentId: "" }}
            onSubmit={(values) =>
              linkTrialApplicationStudentAction(
                applicationId,
                values,
              )
            }
            onSuccess={() => void onCompleted()}
            onCancel={onBack}
            cancelText="返回上一步"
            submitText="关联学生并继续"
          >
            <SelectField<LinkTrialStudentValues>
              name="studentId"
              label="选择学生"
              required
              options={students.map((student) => ({
                value: student.id,
                label: `${student.name}（${student.grade}）`,
              }))}
            />
          </AppForm>
        )}

        {mode === "new" && (
          <AppForm<CreateStudentForTrialValues>
            schema={createStudentForTrialSchema}
            defaultValues={{
              name: studentName,
              grade: studentGrade,
              remark: "",
            }}
            onSubmit={(values) =>
              createStudentForTrialApplicationAction(
                applicationId,
                values,
              )
            }
            onSuccess={() => void onCompleted()}
            onCancel={onBack}
            cancelText="返回上一步"
            submitText="创建学生并继续"
          >
            <TextField<CreateStudentForTrialValues>
              name="name"
              label="学生姓名"
              required
            />

            <TextField<CreateStudentForTrialValues>
              name="grade"
              label="学生年级"
              required
            />

            <TextareaField<CreateStudentForTrialValues>
              name="remark"
              label="学生备注"
              placeholder="填写学生英语基础、学习情况等"
            />
          </AppForm>
        )}
      </CardContent>
    </Card>
  );
}
