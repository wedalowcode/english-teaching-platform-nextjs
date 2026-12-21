// 用户状态显示文案
// 必须使用 as const 保留字面量类型，
// 否则 keyof 会退化成 string，与抽屉、表单里的 "active" | "disabled" 不兼容
export const USER_STATUS_LABELS = {
  active: "正常",
  disabled: "禁用",
} as const;

// 根据状态获取显示文案
export function getUserStatusLabel(
  status: string | null | undefined
) {
  if (!status) {
    return "未设置";
  }

  return (
    USER_STATUS_LABELS[status as UserStatus] ?? status
  );
}

export type UserStatus = keyof typeof USER_STATUS_LABELS;