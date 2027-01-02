// 权限模块和权限清单
export const PERMISSION_GROUPS = [
  {
    label: "用户管理",
    permissions: [
      {
        code: "user:read",
        label: "查看用户",
      },
      {
        code: "user:create",
        label: "创建用户",
      },
      {
        code: "user:update",
        label: "修改用户",
      },
      {
        code: "user:delete",
        label: "删除用户",
      },
      {
        code: "user:reset_password",
        label: "重置密码",
      },
      {
        code: "user:change_status",
        label: "启用禁用用户",
      },
    ],
  },
  {
    label: "角色管理",
    permissions: [
      {
        code: "role:read",
        label: "查看角色",
      },
      {
        code: "role:create",
        label: "创建角色",
      },
      {
        code: "role:update",
        label: "修改角色",
      },
      {
        code: "role:delete",
        label: "删除角色",
      },
      {
        code: "role:assign_users",
        label: "分配用户",
      },
      {
        code: "role:assign_permission",
        label: "分配权限",
      },
    ],
  },
  {
    label: "审计日志",
    permissions: [
      {
        code: "audit:read",
        label: "查看审计日志",
      },
    ],
  },
  {
    label: "客户管理",
    permissions: [
      {
        code: "customer:read",
        label: "查看客户",
      },
      {
        code: "customer:create",
        label: "新增客户",
      },
      {
        code: "customer:update",
        label: "修改客户",
      },
      {
        code: "customer:delete",
        label: "删除客户",
      },
      {
        code: "customer:follow",
        label: "新增跟进记录",
      },
      {
        code: "customer:apply_trial",
        label: "提交试听申请",
      },
    ],
  },
  {
    label: "教练管理",
    permissions: [
      {
        code: "coach:read",
        label: "查看教练",
      },
      {
        code: "coach:create",
        label: "新增教练",
      },
      {
        code: "coach:update",
        label: "修改教练",
      },
    ],
  },
  {
    label: "试听申请管理",
    permissions: [
      {
        code: "trial_application:read",
        label: "查看试听申请",
      },
      {
        code: "trial_application:read_all",
        label: "查看全部试听申请",
      },
      {
        code: "trial_application:review",
        label: "审核试听申请",
      },
    ],
  },
] as const;

// 从权限清单推导权限编码类型
export type PermissionCode =
  (typeof PERMISSION_GROUPS)[number]["permissions"][number]["code"];

// 所有权限编码
export const PERMISSION_CODES: PermissionCode[] = PERMISSION_GROUPS.flatMap(
  (group) => group.permissions.map((permission) => permission.code),
);

// 运行时判断权限编码是否合法
export function isPermissionCode(value: string): value is PermissionCode {
  return PERMISSION_CODES.includes(value as PermissionCode);
}
