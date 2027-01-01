// 教练状态显示文案
export const COACH_STATUS_LABELS = {
  active: "正常",
  disabled: "停用",
} as const;

export type CoachStatus = keyof typeof COACH_STATUS_LABELS;

// 教练列表每页显示数量
export const COACH_PAGE_SIZES = [
  10,
  20,
  50,
] as const;

// 教练列表允许排序的字段
export const COACH_SORT_FIELDS = [
  "name",
  "createdAt",
] as const;

// 获取教练状态名称
export function getCoachStatusLabel(status: string) {
  return (
    COACH_STATUS_LABELS[
      status as CoachStatus
    ] ?? status
  );
}