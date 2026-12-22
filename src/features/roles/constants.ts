export const ROLE_TYPE_LABELS = {
  system: "系统角色",
  custom: "自定义角色",
} as const;

export type RoleType = keyof typeof ROLE_TYPE_LABELS;

export function getRoleTypeLabel(isSystem: boolean) {
  return ROLE_TYPE_LABELS[isSystem ? "system" : "custom"];
}