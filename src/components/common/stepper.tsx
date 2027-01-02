"use client";

import { Check, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type StepperStep = {
  id: string;
  title: string;
  icon?: LucideIcon;
};

type StepperProps = {
  steps: StepperStep[];
  // 当前步骤 id；传入 null 表示所有步骤都已完成
  currentStep: string | null;
  className?: string;
};

// 通用的水平步骤指示器，仅用于展示进度，不支持点击切换
export function Stepper({
  steps,
  currentStep,
  className,
}: StepperProps) {
  const currentIndex = steps.findIndex(
    (step) => step.id === currentStep,
  );

  return (
    <ol
      className={cn("flex w-full items-center", className)}
      aria-label="步骤进度"
    >
      {steps.map((step, index) => {
        const Icon = step.icon;

        const completed =
          currentStep === null || index < currentIndex;

        const active = currentStep === step.id;

        return (
          <li
            key={step.id}
            className={cn(
              "flex items-center",
              index < steps.length - 1 && "min-w-0 flex-1",
            )}
          >
            <div
              aria-current={active ? "step" : undefined}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors",
                completed &&
                  "border-emerald-200 bg-emerald-50 text-emerald-700",
                active &&
                  "border-primary bg-primary text-primary-foreground ring-2 ring-primary/20 ring-offset-2",
                !completed &&
                  !active &&
                  "border-border bg-muted text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full",
                  completed && "bg-emerald-600 text-white",
                  active && "bg-primary-foreground/20",
                  !completed && !active && "bg-background",
                )}
              >
                {completed ? (
                  <Check className="size-3" />
                ) : Icon ? (
                  <Icon className="size-3" />
                ) : (
                  <span className="text-[11px]">{index + 1}</span>
                )}
              </span>

              <span className="whitespace-nowrap">{step.title}</span>
            </div>

            {index < steps.length - 1 && (
              <div
                className={cn(
                  "mx-2 h-0.5 min-w-3 flex-1 rounded-full",
                  completed ? "bg-emerald-600" : "bg-muted",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
