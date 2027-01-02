// 试听申请状态显示文案
export const TRIAL_APPLICATION_STATUS_LABELS = {
  pending: "待处理",
  processing: "办理中",
  scheduled: "已安排",
  rejected: "无法安排",
  cancelled: "已撤销",
} as const;

// 试听申请状态类型
export type TrialApplicationStatus =
  keyof typeof TRIAL_APPLICATION_STATUS_LABELS;

// 状态值列表
export const TRIAL_APPLICATION_STATUS_VALUES = [
  "pending",
  "processing",
  "scheduled",
  "rejected",
  "cancelled",
] as const;

// 试听申请列表每页显示数量
export const TRIAL_APPLICATION_PAGE_SIZES = [
  10,
  20,
  50,
] as const;

// 试听申请列表允许排序的字段
export const TRIAL_APPLICATION_SORT_FIELDS = [
  "studentName",
  "createdAt",
] as const;

// 获取申请状态名称
export function getTrialApplicationStatusLabel(status: string) {
  return (
    TRIAL_APPLICATION_STATUS_LABELS[
      status as TrialApplicationStatus
    ] ?? status
  );
}

