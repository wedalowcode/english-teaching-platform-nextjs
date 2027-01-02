"use client";

import { useCallback, useEffect, useState } from "react";

import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

import {
  getTrialApplicationProcessDataAction,
  startTrialApplicationAction,
} from "../actions";

import type { TrialApplicationProcessData } from "../types";

import { ProcessApplicationStep } from "./process-application-step";
import { ProcessCompleteStep } from "./process-complete-step";
import { ProcessRejectForm } from "./process-reject-form";
import { ProcessScheduleStep } from "./process-schedule-step";
import {
  ProcessStepNav,
  type ProcessStep,
} from "./process-step-nav";
import { ProcessStudentStep } from "./process-student-step";

type TrialApplicationProcessDrawerProps = {
  applicationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function TrialApplicationProcessDrawer({
  applicationId,
  open,
  onOpenChange,
}: TrialApplicationProcessDrawerProps) {
  const [data, setData] =
    useState<TrialApplicationProcessData | null>(null);

  const [loading, setLoading] = useState(open);
  const [error, setError] = useState("");

  const [step, setStep] = useState<ProcessStep | "complete">(
    "application",
  );
  const [rejecting, setRejecting] = useState(false);

  // 重新打开时重置状态，避免残留上一次的办理进度
  const [wasOpen, setWasOpen] = useState(open);

  if (wasOpen !== open) {
    setWasOpen(open);

    if (open) {
      setData(null);
      setError("");
      setStep("application");
      setRejecting(false);
      setLoading(true);
    }
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const result =
      await getTrialApplicationProcessDataAction(applicationId);

    if (!result.success || !result.data) {
      setError(
        result.success
          ? "没有获取到数据"
          : result.message,
      );

      setLoading(false);
      return null;
    }

    setData(result.data);
    setLoading(false);

    return result.data;
  }, [applicationId]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    getTrialApplicationProcessDataAction(applicationId).then(
      (result) => {
        if (cancelled) return;

        if (!result.success || !result.data) {
          setError(
            result.success
              ? "没有获取到数据"
              : result.message,
          );

          setLoading(false);
          return;
        }

        setData(result.data);

        setStep(
          result.data.application.status === "scheduled"
            ? "complete"
            : "application",
        );

        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [open, applicationId]);

  async function handleStartProcess() {
    const result = await startTrialApplicationAction(applicationId);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("已开始办理");

    const latest = await loadData();

    if (!latest) return;

    setStep(
      latest.application.student ? "schedule" : "student",
    );
  }

  async function handleStudentCompleted() {
    const latest = await loadData();

    if (latest?.application.student) {
      setStep("schedule");
    }
  }

  async function handleScheduleCompleted() {
    const latest = await loadData();

    if (latest?.application.lesson) {
      setStep("complete");
    }
  }

  function handleRejected() {
    toast.success("申请已标记为无法安排");
    onOpenChange(false);
  }

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      swipeDirection="right"
    >
      <DrawerContent className="h-full w-full sm:max-w-2xl">
        <DrawerHeader>
          <DrawerTitle>试听申请办理</DrawerTitle>

          <DrawerDescription>
            查看申请信息，建立学生档案并安排试听课程。
          </DrawerDescription>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading && (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          )}

          {!loading && error && (
            <Alert variant="destructive">
              <AlertCircle />

              <AlertTitle>加载失败</AlertTitle>

              <AlertDescription>{error}</AlertDescription>

              <AlertAction>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadData()}
                >
                  重新加载
                </Button>
              </AlertAction>
            </Alert>
          )}

          {!loading && !error && data && (
            <div className="space-y-6">
              <ProcessStepNav currentStep={step} />

              {step === "application" && (
                <ProcessApplicationStep
                  application={data.application}
                  onStart={() => void handleStartProcess()}
                  onContinue={() =>
                    setStep(
                      data.application.student
                        ? "schedule"
                        : "student",
                    )
                  }
                />
              )}

              {step === "student" && (
                <ProcessStudentStep
                  applicationId={applicationId}
                  studentName={data.application.studentName}
                  studentGrade={data.application.studentGrade}
                  students={data.students}
                  onBack={() => setStep("application")}
                  onCompleted={handleStudentCompleted}
                />
              )}

              {step === "schedule" && data.application.student && (
                <ProcessScheduleStep
                  applicationId={applicationId}
                  student={data.application.student}
                  coaches={data.coaches}
                  onBack={() => setStep("student")}
                  onCompleted={handleScheduleCompleted}
                />
              )}

              {step === "complete" &&
                data.application.student &&
                data.application.lesson && (
                  <ProcessCompleteStep
                    student={data.application.student}
                    lesson={data.application.lesson}
                    onFinish={() => onOpenChange(false)}
                  />
                )}

              {(data.application.status === "pending" ||
                data.application.status === "processing") && (
                <div className="border-t pt-4">
                  {rejecting ? (
                    <ProcessRejectForm
                      applicationId={applicationId}
                      onCancel={() => setRejecting(false)}
                      onSuccess={handleRejected}
                    />
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRejecting(true)}
                    >
                      无法安排试听
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
