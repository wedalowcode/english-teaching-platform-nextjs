"use client";

import {
  CalendarClock,
  ClipboardList,
  GraduationCap,
} from "lucide-react";

import {
  Stepper,
  type StepperStep,
} from "@/components/common/stepper";

export type ProcessStep = "application" | "student" | "schedule";

const PROCESS_STEPS: StepperStep[] = [
  {
    id: "application",
    title: "确认申请",
    icon: ClipboardList,
  },
  {
    id: "student",
    title: "学生档案",
    icon: GraduationCap,
  },
  {
    id: "schedule",
    title: "安排试听",
    icon: CalendarClock,
  },
];

type ProcessStepNavProps = {
  currentStep: ProcessStep | "complete";
};

// 试听申请办理步骤导航
export function ProcessStepNav({ currentStep }: ProcessStepNavProps) {
  return (
    <Stepper
      steps={PROCESS_STEPS}
      currentStep={currentStep === "complete" ? null : currentStep}
    />
  );
}
