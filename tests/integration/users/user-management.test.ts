import { beforeEach, describe, expect, it, vi } from "vitest";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";

import { requireUser } from "@/features/auth/session";

import {
  changeUserStatus,
  createUser,
  deleteUser,
  EmailAlreadyUsedError,
  ProtectedUserScopeError,
  resetUserPassword,
  updateUser,
} from "@/features/users/service";

import {
  LastSuperAdminMemberError,
} from "@/features/roles/errors";

import { PermissionDeniedError } from "@/features/permissions/access";

import type { PermissionCode } from "@/features/permissions/constants";

import type { AuditActor } from "@/features/audit/types";

// 只模拟登录会话
vi.mock("@/features/auth/session", () => ({
  requireUser: vi.fn(),
}));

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

  const role = await prisma.role.create({
    data: {
      name: "测试管理员角色",
      code: `operator_${randomUUID()}`,
      isSystem: false,
    },
  });

  if (permissions.length > 0) {
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({
        roleId: role.id,
        permission,
      })),
    });
  }

  await prisma.userRole.create({
    data: {
      userId: user.id,
      roleId: role.id,
    },
  });

  return user;
}

// 创建普通用户
async function createTargetUser(
  overrides: {
    name?: string;
    status?: string;
  } = {},
) {
  return prisma.user.create({
    data: {
      id: randomUUID(),
      name: overrides.name ?? "测试用户",
      email: `${randomUUID()}@test.local`,
      status: overrides.status ?? "active",
    },
  });
}

// 创建超级管理员
async function createSuperAdmin() {
  const user = await createTargetUser({
    name: "超级管理员",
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

  return user;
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

describe("用户管理 Service", () => {
  beforeEach(() => {
    vi.mocked(requireUser).mockReset();
  });

  it("拥有创建权限可以创建用户并写入密码账号和审计日志", async () => {
    const operator = await createOperator(["user:create"]);

    loginAs(operator);

    const email = `${randomUUID()}@test.local`;

    await createUser(
      {
        name: "新用户",
        phone: "13800000000",
        email,
        password: "Password123!",
      },
      actorOf(operator),
    );

    const saved = await prisma.user.findUniqueOrThrow({
      where: {
        email,
      },
    });

    expect(saved.name).toBe("新用户");
    expect(saved.status).toBe("active");

    const account = await prisma.account.findFirst({
      where: {
        userId: saved.id,
        providerId: "credential",
      },
    });

    expect(account?.password).toBeTruthy();

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "user.create",
        targetId: saved.id,
      },
    });

    expect(audit?.actorId).toBe(operator.id);
    expect(audit?.actorName).toBe(operator.name);
  });

  it("重复邮箱不能创建用户", async () => {
    const operator = await createOperator(["user:create"]);

    const target = await createTargetUser();

    loginAs(operator);

    await expect(
      createUser(
        {
          name: "重复邮箱用户",
          phone: "13800000000",
          email: target.email,
          password: "Password123!",
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(EmailAlreadyUsedError);

    const userCount = await prisma.user.count({
      where: {
        email: target.email,
      },
    });

    expect(userCount).toBe(1);
  });

  it("缺少创建权限不能创建用户", async () => {
    const operator = await createOperator([]);

    loginAs(operator);

    const email = `${randomUUID()}@test.local`;

    await expect(
      createUser(
        {
          name: "无权限用户",
          phone: "13800000000",
          email,
          password: "Password123!",
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(PermissionDeniedError);

    const userCount = await prisma.user.count({
      where: {
        email,
      },
    });

    expect(userCount).toBe(0);
  });

  it("拥有修改权限可以修改用户资料并写入审计日志", async () => {
    const operator = await createOperator(["user:update"]);

    const target = await createTargetUser();

    loginAs(operator);

    await updateUser(
      target.id,
      {
        name: "修改后的用户",
        phone: "13900000000",
        status: "active",
      },
      actorOf(operator),
    );

    const saved = await prisma.user.findUniqueOrThrow({
      where: {
        id: target.id,
      },
    });

    expect(saved.name).toBe("修改后的用户");
    expect(saved.phone).toBe("13900000000");

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "user.update",
        targetId: target.id,
      },
    });

    expect(audit?.actorId).toBe(operator.id);
    expect((audit?.details as { changed?: string[] })?.changed).toEqual(
      expect.arrayContaining(["name", "phone"]),
    );
  });

  it("不能修改权限超出自身范围的用户", async () => {
    const operator = await createOperator(["user:update"]);

    const superAdmin = await createSuperAdmin();

    loginAs(operator);

    await expect(
      updateUser(
        superAdmin.id,
        {
          name: "越权修改",
          phone: "",
          status: "active",
        },
        actorOf(operator),
      ),
    ).rejects.toThrow(ProtectedUserScopeError);

    const saved = await prisma.user.findUniqueOrThrow({
      where: {
        id: superAdmin.id,
      },
    });

    expect(saved.name).toBe("超级管理员");
  });

  it("重置密码后旧会话全部失效并写入审计日志", async () => {
    const operator = await createOperator(["user:reset_password"]);

    const target = await createTargetUser();

    await prisma.account.create({
      data: {
        id: randomUUID(),
        accountId: target.id,
        providerId: "credential",
        userId: target.id,
        password: "old-password-hash",
      },
    });

    await prisma.session.create({
      data: {
        id: randomUUID(),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        token: randomUUID(),
        userId: target.id,
      },
    });

    loginAs(operator);

    await resetUserPassword(target.id, "NewPassword123!", actorOf(operator));

    const account = await prisma.account.findFirstOrThrow({
      where: {
        userId: target.id,
        providerId: "credential",
      },
    });

    expect(account.password).not.toBe("old-password-hash");

    const sessionCount = await prisma.session.count({
      where: {
        userId: target.id,
      },
    });

    expect(sessionCount).toBe(0);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "user.reset_password",
        targetId: target.id,
      },
    });

    expect(audit?.actorId).toBe(operator.id);
  });

  it("禁用用户时清除会话并写入审计日志", async () => {
    const operator = await createOperator(["user:change_status"]);

    const target = await createTargetUser();

    await prisma.session.create({
      data: {
        id: randomUUID(),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        token: randomUUID(),
        userId: target.id,
      },
    });

    loginAs(operator);

    await changeUserStatus(target.id, "disabled", actorOf(operator));

    const saved = await prisma.user.findUniqueOrThrow({
      where: {
        id: target.id,
      },
    });

    expect(saved.status).toBe("disabled");

    const sessionCount = await prisma.session.count({
      where: {
        userId: target.id,
      },
    });

    expect(sessionCount).toBe(0);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "user.disable",
        targetId: target.id,
      },
    });

    expect(audit?.actorId).toBe(operator.id);
  });

  it("不能禁用最后一名启用的超级管理员", async () => {
    const superAdmin = await createSuperAdmin();

    loginAs(superAdmin);

    await expect(
      changeUserStatus(superAdmin.id, "disabled", actorOf(superAdmin)),
    ).rejects.toThrow(LastSuperAdminMemberError);

    const saved = await prisma.user.findUniqueOrThrow({
      where: {
        id: superAdmin.id,
      },
    });

    expect(saved.status).toBe("active");
  });

  it("用户仍负责客户时不能删除", async () => {
    const operator = await createOperator(["user:delete"]);

    const target = await createTargetUser();

    await prisma.customer.create({
      data: {
        name: "测试客户",
        phone: "13800000000",
        source: "referral",
        ownerId: target.id,
      },
    });

    loginAs(operator);

    await expect(
      deleteUser(target.id, actorOf(operator)),
    ).rejects.toThrow("该用户仍负责客户");

    const saved = await prisma.user.findUnique({
      where: {
        id: target.id,
      },
    });

    expect(saved).not.toBeNull();
  });

  it("缺少删除权限不能删除用户", async () => {
    const operator = await createOperator(["user:read"]);

    const target = await createTargetUser();

    loginAs(operator);

    await expect(
      deleteUser(target.id, actorOf(operator)),
    ).rejects.toThrow(PermissionDeniedError);

    const saved = await prisma.user.findUnique({
      where: {
        id: target.id,
      },
    });

    expect(saved).not.toBeNull();
  });
});
