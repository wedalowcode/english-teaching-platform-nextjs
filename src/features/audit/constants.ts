import type {
  AuditAction,
  AuditOutcome,
} from "./types";

// 所有审计操作类型
export const AUDIT_ACTION_VALUES = [
  "user.create",
  "user.update",
  "user.reset_password",
  "user.delete",
  "user.enable",
  "user.disable",
  "role.create",
  "role.update",
  "role.delete",
  "role.member.add",
  "role.member.remove",
  "role.permission.update",
  "role.data_scope.update",
  "customer.create",
  "customer.update",
  "customer.delete",
  "customer.follow_up.create",
  "customer.stage.change",
  "attachment.upload",
  "attachment.delete",
  "coach.create",
  "coach.update",
  "customer.apply_trial",
] as const satisfies readonly AuditAction[];

// 操作类型显示名称
export const AUDIT_ACTION_LABELS: Record<
  AuditAction,
  string
> = {
  "user.create": "创建用户",
  "user.update": "修改用户",
  "user.reset_password": "重置密码",
  "user.delete": "删除用户",
  "user.enable": "启用用户",
  "user.disable": "禁用用户",
  "role.create": "创建角色",
  "role.update": "修改角色",
  "role.delete": "删除角色",
  "role.member.add": "添加角色成员",
  "role.member.remove": "移除角色成员",
  "role.permission.update": "调整角色权限",
  "role.data_scope.update": "调整数据范围",
  "customer.create": "创建客户",
  "customer.update": "修改客户",
  "customer.delete": "删除客户",
  "customer.follow_up.create": "新增跟进记录",
  "customer.stage.change": "客户阶段变更",
  "attachment.upload": "上传附件",
  "attachment.delete": "删除附件",
  "coach.create": "创建教练",
  "coach.update": "修改教练",
  "customer.apply_trial": "提交试听申请",
};

// 操作结果显示名称
export const AUDIT_OUTCOME_LABELS: Record<
  AuditOutcome,
  string
> = {
  success: "成功",
  denied: "拒绝",
  failed: "失败",
};