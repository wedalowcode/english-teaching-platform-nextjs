"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { AppForm } from "@/components/form/app-form";
import { DateTimeField } from "@/components/form/fields/date-time-field";
import { SelectField } from "@/components/form/fields/select-field";
import { TextField } from "@/components/form/fields/text-field";
import { TextareaField } from "@/components/form/fields/textarea-field";

import { DescriptionList } from "@/components/common/description-list";

import { scheduleTrialLessonAction } from "../actions";

import {
  scheduleTrialLessonSchema,
  type ScheduleTrialLessonValues,
} from "../schema";

import type {
  TrialApplicationProcessData,
  TrialCoachOption,
} from "../types";

type ProcessScheduleStepProps = {
  applicationId: string;
  student: NonNullable<
    TrialApplicationProcessData["application"]["student"]
  >;
  coaches: TrialCoachOption[];
  onBack: () => void;
  onCompleted: () => Promise<void>;
};

// 办理第三步：安排试听课程
export function ProcessScheduleStep({
  applicationId,
  student,
  coaches,
  onBack,
  onCompleted,
}: ProcessScheduleStepProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>安排试听课程</CardTitle>
        <CardDescription>
          选择教练、上课时间并填写腾讯会议链接。
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <DescriptionList
          items={[
            {
              label: "上课学生",
              value: `${student.name}（${student.grade}）`,
            },
          ]}
        />

        <AppForm<ScheduleTrialLessonValues>
          schema={scheduleTrialLessonSchema}
          defaultValues={{
            coachId: "",
            startsAt: "",
            endsAt: "",
            meetingUrl: "",
            remark: "",
          }}
          onSubmit={(values) =>
            scheduleTrialLessonAction(applicationId, values)
          }
          onSuccess={() => void onCompleted()}
          onCancel={onBack}
          cancelText="返回上一步"
          submitText="保存排课"
        >
          <SelectField<ScheduleTrialLessonValues>
            name="coachId"
            label="选择教练"
            required
            options={coaches.map((coach) => ({
              value: coach.id,
              label: `${coach.name}（${coach.phone}）`,
            }))}
          />

          <DateTimeField<ScheduleTrialLessonValues>
            name="startsAt"
            label="试听开始时间"
            required
          />

          <DateTimeField<ScheduleTrialLessonValues>
            name="endsAt"
            label="试听结束时间"
            required
          />

          <TextField<ScheduleTrialLessonValues>
            name="meetingUrl"
            label="腾讯会议链接"
            required
            placeholder="请输入腾讯会议链接"
          />

          <TextareaField<ScheduleTrialLessonValues>
            name="remark"
            label="课程备注"
            placeholder="填写本次试听课程的其他说明"
          />
        </AppForm>
      </CardContent>
    </Card>
  );
}
