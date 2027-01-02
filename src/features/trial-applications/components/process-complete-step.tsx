"use client";

import { CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";

import { DescriptionList } from "@/components/common/description-list";

import { formatDateTimeMinute } from "@/lib/format-date";

import type { TrialApplicationProcessData } from "../types";

type ProcessCompleteStepProps = {
  student: NonNullable<
    TrialApplicationProcessData["application"]["student"]
  >;
  lesson: NonNullable<
    TrialApplicationProcessData["application"]["lesson"]
  >;
  onFinish: () => void;
};

// 办理完成：展示已安排的试听课程
export function ProcessCompleteStep({
  student,
  lesson,
  onFinish,
}: ProcessCompleteStepProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-col items-center gap-2 text-center">
          <CheckCircle2 className="size-10 text-green-600" />

          <CardTitle>试听课程安排成功</CardTitle>

          <CardDescription>
            学生档案和课程信息已经保存。
          </CardDescription>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <DescriptionList
            items={[
              {
                label: "学生",
                value: student.name,
              },
              {
                label: "教练",
                value: lesson.coach.name,
              },
              {
                label: "试听时间",
                value: `${formatDateTimeMinute(lesson.startsAt)} - ${formatDateTimeMinute(lesson.endsAt)}`,
              },
              {
                label: "腾讯会议链接",
                value: lesson.meetingUrl || "未填写",
              },
            ]}
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={onFinish}>完成</Button>
      </div>
    </div>
  );
}
