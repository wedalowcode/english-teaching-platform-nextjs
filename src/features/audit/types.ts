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
  | "role.permission.update"
  | "role.data_scope.update";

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