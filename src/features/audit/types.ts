export type AuditAction =
  | "user.create"
  | "user.update"
  | "user.reset_password"
  | "user.delete"
  | "user.enable"
  | "user.disable"
  | "role.create"
  | "role.update"
  | "role.delete"
  | "role.member.add"
  | "role.member.remove"
  | "role.permission.update"
  | "role.data_scope.update"
  | "customer.create"
  | "customer.update"
  | "customer.delete"
  | "customer.follow_up.create"
  | "customer.stage.change"
  | "attachment.upload"
  | "attachment.delete"
  | "coach.create"
  | "coach.update"
  | "customer.apply_trial"
  | "trial_application.process"
  | "trial_application.student.assign"
  | "trial_application.lesson.schedule"
  | "trial_application.reject";



export type AuditOutcome =
  | "success"
  | "denied"
  | "failed";

export type AuditActor = {
  id: string;
  name: string;
  email: string;
  ip?: string;
  userAgent?: string;
};

// 审计日志列表行
export type AuditLogListRow = {
  id: string;
  createdAt: Date;

  actorId: string;
  actorName: string;
  actorEmail: string;

  action: AuditAction;
  outcome: AuditOutcome;

  targetType: string;
  targetId: string;
  targetLabel: string | null;

  ip: string | null;
};