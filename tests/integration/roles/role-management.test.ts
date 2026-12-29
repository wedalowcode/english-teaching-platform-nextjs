import { beforeEach, describe, expect, it, vi } from "vitest";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";

import { requireUser } from "@/features/auth/session";

import {
  addRoleMembers,
  createRole,
  deleteRole,
  removeRoleMember,
  saveRolePermissions,
  updateRole,
} from "@/features/roles/service";

import {
  CannotGrantDataScopeError,
  CannotGrantPermissionError,
  DisabledUserCannotBeMemberError,
  LastSuperAdminMemberError,
  ProtectedRoleScopeError,
  ProtectedSuperAdminMembersError,
  ProtectedSystemRoleDeleteError,
  ProtectedSystemRoleError,
  ProtectedSystemRolePermissionError,
  RoleCodeAlreadyExistsError,
  RoleHasMembersError,
} from "@/features/roles/errors";

import { PermissionDeniedError } from "@/features/permissions/access";

import type { PermissionCode } from "@/features/permissions/constants";

import type { AuditActor } from "@/features/audit/types";

// 只模拟登录会话
vi.mock("@/features/auth/session", () => ({
  requireUser: vi.fn(),
}));

// 创建带有指定权限的角色
async function createRoleRow(
  options: {
    code?: string;
    isSystem?: boolean;
    permissions?: PermissionCode[];
  } = {},
) {
  const role = await prisma.role.create({
    data: {
      name: "测试角色",
      code: options.code ?? `role_${randomUUID()}`,
      isSystem: options.isSystem ?? false,
    },
  });

  if (options.permissions && options.permissions.length > 0) {
    await prisma.rolePermission.createMany({
      data: options.permissions.map((permission) => ({
        roleId: role.id,
        permission,
      })),
    });
  }

  return role;
}

// 创建带有指定权限的操作人
async function createOperator(permissions: PermissionCode[]) {
  const user = await prisma.user.create({
    data: {
      id: randomUUID(),
      name: "测试管理员",
      email: `${randomUUID()}@test.local`,
      status: "active",
    },
  });

  const role = await createRoleRow({
    code: `operator_${randomUUID()}`,
    permissions,
  });

  await prisma.userRole.create({
    data: {
      userId: user.id,
      roleId: role.id,
    },
  });

  return user;
}

// 创建超级管理员
async function createSuperAdmin() {
  const user = await prisma.user.create({
    data: {
      id: randomUUID(),
      name: "超级管理员",
      email: `${randomUUID()}@test.local`,
      status: "active",
    },
  });

  const role = await prisma.role.create({
    data: {
      name: "超级管理员",
      code: "super_admin",
      isSystem: true,
    },
  });

  await prisma.userRole.create({
    data: {
      userId: user.id,
      roleId: role.id,
    },
  });

  return { user, role };
}

// 创建普通用户
async function createTargetUser(
  overrides: {
    status?: string;
  } = {},
) {
  return prisma.user.create({
    data: {
      id: randomUUID(),
      name: "测试用户",
      email: `${randomUUID()}@test.local`,
      status: overrides.status ?? "active",
    },
  });
}

// 设置当前登录用户
function loginAs(user: {
  id: string;
  name: string;
  email: string;
  status: string | null;
}) {
  vi.mocked(requireUser).mockResolvedValue(
    user as Awaited<ReturnType<typeof requireUser>>,
  );
}

// 构造审计操作人
function actorOf(user: {
  id: string;
  name: string;
  email: string;
}): AuditActor {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

describe("角色管理 Service", () => {
  beforeEach(() => {
    vi.mocked(requireUser).mockReset();
  });

  it("拥有创建权限可以创建角色并写入审计日志", async () => {
    const operator = await createOperator(["role:create"]);

    loginAs(operator);

    const role = await createRole(
      {
        name: "教师",
        code: "teacher",
        description: "授课老师",
      },
      actorOf(operator),
    );

    expect(role.name).toBe("教师");
    expect(role.code).toBe("teacher");
    expect(role.isSystem).toBe(false);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "role.create",
        targetId: role.id,
      },
    });

    expect(audit?.actorId).toBe(operator.id);
  });

  it("重复角色编码不能创建角色", async () => {
    const operator = await createOperator(["role:create"]);

    await createRoleRow({
      code: "duplicate_role",
    });

    loginAs(operator);

    await expect(
      createRole(
        {
          name: "重复编码角色",
          code: "duplicate_role",
          description: "",
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(RoleCodeAlreadyExistsError);

    const roleCount = await prisma.role.count({
      where: {
        code: "duplicate_role",
      },
    });

    expect(roleCount).toBe(1);
  });

  it("缺少创建权限不能创建角色", async () => {
    const operator = await createOperator([]);

    loginAs(operator);

    await expect(
      createRole(
        {
          name: "无权限角色",
          code: "no_permission_role",
          description: "",
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(PermissionDeniedError);

    const roleCount = await prisma.role.count({
      where: {
        code: "no_permission_role",
      },
    });

    expect(roleCount).toBe(0);
  });

  it("系统角色不允许修改", async () => {
    const operator = await createOperator(["role:update"]);

    const role = await createRoleRow({
      code: "system_role",
      isSystem: true,
    });

    loginAs(operator);

    await expect(
      updateRole(
        role.id,
        {
          name: "修改系统角色",
          description: "",
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(ProtectedSystemRoleError);

    const saved = await prisma.role.findUniqueOrThrow({
      where: {
        id: role.id,
      },
    });

    expect(saved.name).toBe("测试角色");
  });

  it("系统角色不允许删除", async () => {
    const operator = await createOperator(["role:delete"]);

    const role = await createRoleRow({
      code: "system_role_delete",
      isSystem: true,
    });

    loginAs(operator);

    await expect(
      deleteRole(role.id, actorOf(operator)),
    ).rejects.toThrow(ProtectedSystemRoleDeleteError);

    const saved = await prisma.role.findUnique({
      where: {
        id: role.id,
      },
    });

    expect(saved).not.toBeNull();
  });

  it("存在成员的角色不能删除", async () => {
    const operator = await createOperator(["role:delete"]);

    const role = await createRoleRow();

    const member = await createTargetUser();

    await prisma.userRole.create({
      data: {
        userId: member.id,
        roleId: role.id,
      },
    });

    loginAs(operator);

    await expect(
      deleteRole(role.id, actorOf(operator)),
    ).rejects.toThrow(RoleHasMembersError);

    const saved = await prisma.role.findUnique({
      where: {
        id: role.id,
      },
    });

    expect(saved).not.toBeNull();
  });

  it("系统角色不允许修改权限", async () => {
    const { user: superAdmin } = await createSuperAdmin();

    const role = await createRoleRow({
      code: "system_role_permission",
      isSystem: true,
    });

    loginAs(superAdmin);

    await expect(
      saveRolePermissions(
        role.id,
        {
          add: [],
          remove: [],
          dataScopes: [],
        },
        actorOf(superAdmin),
      ),
    ).rejects.toThrow(ProtectedSystemRolePermissionError);
  });

  it("普通管理员不能授予自己没有的权限", async () => {
    const operator = await createOperator(["role:assign_permission"]);

    const role = await createRoleRow();

    loginAs(operator);

    await expect(
      saveRolePermissions(
        role.id,
        {
          add: ["user:delete"],
          remove: [],
          dataScopes: [],
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(CannotGrantPermissionError);

    const permissionCount = await prisma.rolePermission.count({
      where: {
        roleId: role.id,
      },
    });

    expect(permissionCount).toBe(0);
  });

  it("普通管理员不能修改权限超出自身范围的角色", async () => {
    const operator = await createOperator(["role:assign_permission"]);

    const role = await createRoleRow({
      permissions: ["user:delete"],
    });

    loginAs(operator);

    await expect(
      saveRolePermissions(
        role.id,
        {
          add: [],
          remove: ["user:delete"],
          dataScopes: [],
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(ProtectedRoleScopeError);

    const permissionCount = await prisma.rolePermission.count({
      where: {
        roleId: role.id,
      },
    });

    expect(permissionCount).toBe(1);
  });

  it("普通管理员不能授予自身没有的 ALL 数据范围", async () => {
    const operator = await createOperator([
      "role:assign_permission",
      "customer:read",
    ]);

    const role = await createRoleRow();

    loginAs(operator);

    await expect(
      saveRolePermissions(
        role.id,
        {
          add: [],
          remove: [],
          dataScopes: [
            {
              resource: "customer",
              scope: "ALL",
            },
          ],
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(CannotGrantDataScopeError);

    const scopeCount = await prisma.roleDataScope.count({
      where: {
        roleId: role.id,
      },
    });

    expect(scopeCount).toBe(0);
  });

  it("已禁用的用户不能加入角色", async () => {
    const operator = await createOperator(["role:assign_users"]);

    const role = await createRoleRow();

    const disabledUser = await createTargetUser({
      status: "disabled",
    });

    loginAs(operator);

    await expect(
      addRoleMembers(role.id, [disabledUser.id], actorOf(operator)),
    ).rejects.toThrow(DisabledUserCannotBeMemberError);

    const memberCount = await prisma.userRole.count({
      where: {
        roleId: role.id,
        userId: disabledUser.id,
      },
    });

    expect(memberCount).toBe(0);
  });

  it("普通管理员不能维护超级管理员角色的成员", async () => {
    const operator = await createOperator(["role:assign_users"]);

    const { role: superAdminRole } = await createSuperAdmin();

    const target = await createTargetUser();

    loginAs(operator);

    await expect(
      addRoleMembers(superAdminRole.id, [target.id], actorOf(operator)),
    ).rejects.toThrow(ProtectedSuperAdminMembersError);

    const memberCount = await prisma.userRole.count({
      where: {
        roleId: superAdminRole.id,
        userId: target.id,
      },
    });

    expect(memberCount).toBe(0);
  });

  it("不能移除最后一名启用的超级管理员", async () => {
    const { user: superAdmin, role: superAdminRole } =
      await createSuperAdmin();

    loginAs(superAdmin);

    await expect(
      removeRoleMember(superAdminRole.id, superAdmin.id, actorOf(superAdmin)),
    ).rejects.toThrow(LastSuperAdminMemberError);

    const memberCount = await prisma.userRole.count({
      where: {
        roleId: superAdminRole.id,
        userId: superAdmin.id,
      },
    });

    expect(memberCount).toBe(1);
  });

  it("添加角色成员成功并写入审计日志", async () => {
    const { user: superAdmin } = await createSuperAdmin();

    const role = await createRoleRow();

    const target = await createTargetUser();

    loginAs(superAdmin);

    const count = await addRoleMembers(
      role.id,
      [target.id],
      actorOf(superAdmin),
    );

    expect(count).toBe(1);

    const memberCount = await prisma.userRole.count({
      where: {
        roleId: role.id,
        userId: target.id,
      },
    });

    expect(memberCount).toBe(1);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "role.member.add",
        targetId: role.id,
      },
    });

    expect(audit?.actorId).toBe(superAdmin.id);
  });

  it("移除角色成员成功并写入审计日志", async () => {
    const { user: superAdmin } = await createSuperAdmin();

    const role = await createRoleRow();

    const target = await createTargetUser();

    await prisma.userRole.create({
      data: {
        userId: target.id,
        roleId: role.id,
      },
    });

    loginAs(superAdmin);

    const removed = await removeRoleMember(
      role.id,
      target.id,
      actorOf(superAdmin),
    );

    expect(removed).toBe(true);

    const memberCount = await prisma.userRole.count({
      where: {
        roleId: role.id,
        userId: target.id,
      },
    });

    expect(memberCount).toBe(0);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "role.member.remove",
        targetId: role.id,
      },
    });

    expect(audit?.actorId).toBe(superAdmin.id);
  });
});
