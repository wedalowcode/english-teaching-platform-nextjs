"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  DescriptionList,
  type DescriptionItem,
} from "@/components/common/description-list";

import { formatDateTimeMinute } from "@/lib/format-date";

import type { TrialApplicationProcessData } from "../types";

type ProcessApplicationStepProps = {
  application: TrialApplicationProcessData["application"];
  onStart: () => void;
  onContinue: () => void;
};

// 办理第一步：确认试听申请信息
export function ProcessApplicationStep({
  application,
  onStart,
  onContinue,
}: ProcessApplicationStepProps) {
  const items: DescriptionItem[] = [
    {
      label: "学生姓名",
      value: application.studentName,
    },
    {
      label: "学生年级",
      value: application.studentGrade,
    },
    {
      label: "客户 / 家长",
      value: application.customer.name,
    },
    {
      label: "联系电话",
      value: application.customer.phone,
    },
    {
      label: "期望试听时间",
      value: application.preferredTime,
    },
    {
      label: "提交代理",
      value: application.createdByName,
    },
    {
      label: "当前处理人",
      value: application.handledByName || "尚未开始办理",
    },
    {
      label: "申请时间",
      value: formatDateTimeMinute(application.createdAt),
    },
    {
      label: "试听要求",
      value: application.remark || "未填写",
      span: 2,
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>申请信息</CardTitle>
          <CardDescription>查看代理提交的试听需求。</CardDescription>
        </CardHeader>

        <CardContent>
          <DescriptionList columns={2} items={items} />
        </CardContent>
      </Card>

      {application.status === "pending" && (
        <Button onClick={onStart}>开始办理</Button>
      )}

      {application.status === "processing" && (
        <div className="space-y-3">
          <Alert>
            <AlertDescription>
              当前申请正在办理中，可以继续完成学生档案和排课。
            </AlertDescription>
          </Alert>

          <Button onClick={onContinue}>继续办理</Button>
        </div>
      )}
    </div>
  );
}
