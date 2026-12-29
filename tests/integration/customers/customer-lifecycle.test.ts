import { beforeEach, describe, expect, it, vi } from "vitest";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";

import { requireUser } from "@/features/auth/session";

import {
  changeCustomerStage,
  createCustomerFollowUp,
  deleteCustomer,
  listCustomerStageLogs,
  updateCustomer,
} from "@/features/customers/service";

import {
  CustomerHasFollowUpsError,
  CustomerHasStageLogsError,
  CustomerNotFoundError,
  CustomerStageTransitionError,
} from "@/features/customers/errors";

import { PermissionDeniedError } from "@/features/permissions/access";

import type { PermissionCode } from "@/features/permissions/constants";

import type { AuditActor } from "@/features/audit/types";

// 只模拟登录会话
vi.mock("@/features/auth/session", () => ({
  requireUser: vi.fn(),
}));

type CreateSalesOptions = {
  permissions?: PermissionCode[];
  scope?: "SELF" | "ALL";
};

// 创建销售用户
async function createSales(options: CreateSalesOptions = {}) {
  const {
    permissions = ["customer:read", "customer:follow"],
    scope = "SELF",
  } = options;

  const user = await prisma.user.create({
    data: {
      id: randomUUID(),
      name: "测试销售",
      email: `${randomUUID()}@test.local`,
      status: "active",
    },
  });

  const role = await prisma.role.create({
    data: {
      name: "销售角色",
      code: `sales_${randomUUID()}`,
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({
      roleId: role.id,
      permission,
    })),
  });

  await prisma.roleDataScope.create({
    data: {
      roleId: role.id,
      resource: "customer",
      scope,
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

// 创建客户
async function createCustomer(
  ownerId: string,
  overrides: {
    stage?: string;
    nextFollowAt?: Date;
  } = {},
) {
  return prisma.customer.create({
    data: {
      name: "测试客户",
      phone: "13800000000",
      source: "referral",
      ownerId,
      ...overrides,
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

describe("客户生命周期 Service", () => {
  beforeEach(() => {
    vi.mocked(requireUser).mockReset();
  });

  it("SELF 用户可以修改自己客户的阶段", async () => {
    const a = await createSales();

    const customer = await createCustomer(a.id);

    loginAs(a);

    await changeCustomerStage(
      {
        customerId: customer.id.toString(),
        toStage: "following",
      },
      actorOf(a),
    );

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(saved.stage).toBe("following");
  });

  it("SELF 用户不能修改其他人的客户阶段", async () => {
    const a = await createSales();

    const b = await createSales();

    const customer = await createCustomer(b.id);

    loginAs(a);

    await expect(
      changeCustomerStage(
        {
          customerId: customer.id.toString(),
          toStage: "following",
        },
        actorOf(a),
      ),
    ).rejects.toThrow(CustomerNotFoundError);

    const saved = await prisma.customer.findUnique({
      where: {
        id: customer.id,
      },
      select: {
        stage: true,
      },
    });

    expect(saved?.stage).toBe("new");
  });

  it("SELF 用户不能修改其他人的客户", async () => {
    const a = await createSales({
      permissions: ["customer:read", "customer:update"],
    });

    const b = await createSales();

    const customer = await createCustomer(b.id);

    loginAs(a);

    await expect(
      updateCustomer(
        customer.id.toString(),
        {
          name: "被篡改的客户",
          phone: "13900000000",
          source: "douyin",
          ownerId: a.id,
        },
        actorOf(a),
      ),
    ).rejects.toThrow(CustomerNotFoundError);

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(saved.name).toBe("测试客户");
  });

  it("SELF 用户不能删除其他人的客户", async () => {
    const a = await createSales({
      permissions: ["customer:read", "customer:delete"],
    });

    const b = await createSales();

    const customer = await createCustomer(b.id);

    loginAs(a);

    await expect(
      deleteCustomer(customer.id.toString(), actorOf(a)),
    ).rejects.toThrow(CustomerNotFoundError);

    const saved = await prisma.customer.findUnique({
      where: {
        id: customer.id,
      },
    });

    expect(saved).not.toBeNull();
  });

  it("SELF 用户不能跟进其他人的客户", async () => {
    const a = await createSales();

    const b = await createSales();

    const customer = await createCustomer(b.id);

    loginAs(a);

    await expect(
      createCustomerFollowUp(
        customer.id.toString(),
        {
          method: "phone",
          content: "越权跟进",
          nextFollowAt: "",
        },
        actorOf(a),
      ),
    ).rejects.toThrow(CustomerNotFoundError);

    const followUpCount = await prisma.customerFollowUp.count({
      where: {
        customerId: customer.id,
      },
    });

    expect(followUpCount).toBe(0);
  });

  it("SELF 用户不能查看其他人的阶段历史", async () => {
    const a = await createSales();

    const b = await createSales();

    const customer = await createCustomer(b.id, {
      stage: "following",
    });

    await prisma.customerStageLog.create({
      data: {
        customerId: customer.id,
        fromStage: "new",
        toStage: "following",
        createdById: b.id,
      },
    });

    loginAs(a);

    await expect(
      listCustomerStageLogs(customer.id.toString()),
    ).rejects.toThrow(CustomerNotFoundError);
  });

  it("缺少 customer:follow 权限不能修改客户阶段", async () => {
    const readOnly = await createSales({
      permissions: ["customer:read"],
    });

    const customer = await createCustomer(readOnly.id);

    loginAs(readOnly);

    await expect(
      changeCustomerStage(
        {
          customerId: customer.id.toString(),
          toStage: "following",
        },
        actorOf(readOnly),
      ),
    ).rejects.toThrow(PermissionDeniedError);

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(saved.stage).toBe("new");

    const stageLogCount = await prisma.customerStageLog.count({
      where: {
        customerId: customer.id,
      },
    });

    expect(stageLogCount).toBe(0);
  });

  it("缺少 customer:follow 权限不能添加跟进记录", async () => {
    const readOnly = await createSales({
      permissions: ["customer:read"],
    });

    const customer = await createCustomer(readOnly.id);

    loginAs(readOnly);

    await expect(
      createCustomerFollowUp(
        customer.id.toString(),
        {
          method: "phone",
          content: "无权限跟进",
          nextFollowAt: "",
        },
        actorOf(readOnly),
      ),
    ).rejects.toThrow(PermissionDeniedError);

    const followUpCount = await prisma.customerFollowUp.count({
      where: {
        customerId: customer.id,
      },
    });

    expect(followUpCount).toBe(0);
  });

  it("缺少 customer:delete 权限不能删除客户", async () => {
    const noDelete = await createSales({
      permissions: ["customer:read"],
    });

    const customer = await createCustomer(noDelete.id);

    loginAs(noDelete);

    await expect(
      deleteCustomer(customer.id.toString(), actorOf(noDelete)),
    ).rejects.toThrow(PermissionDeniedError);

    const saved = await prisma.customer.findUnique({
      where: {
        id: customer.id,
      },
    });

    expect(saved).not.toBeNull();
  });

  it("不允许的阶段流转必须失败", async () => {
    const a = await createSales();

    const customer = await createCustomer(a.id);

    loginAs(a);

    await expect(
      changeCustomerStage(
        {
          customerId: customer.id.toString(),
          toStage: "enrolled",
        },
        actorOf(a),
      ),
    ).rejects.toThrow(CustomerStageTransitionError);

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(saved.stage).toBe("new");

    const stageLogCount = await prisma.customerStageLog.count({
      where: {
        customerId: customer.id,
      },
    });

    expect(stageLogCount).toBe(0);
  });

  it("首次跟进自动将新线索推进到跟进中", async () => {
    const a = await createSales();

    const customer = await createCustomer(a.id);

    loginAs(a);

    await createCustomerFollowUp(
      customer.id.toString(),
      {
        method: "phone",
        content: "首次沟通",
        nextFollowAt: "",
      },
      actorOf(a),
    );

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(saved.stage).toBe("following");
    expect(saved.lastFollowAt).not.toBeNull();
    expect(saved.stageChangedAt).not.toBeNull();

    const stageLogs = await prisma.customerStageLog.findMany({
      where: {
        customerId: customer.id,
      },
    });

    expect(stageLogs).toHaveLength(1);
    expect(stageLogs[0].fromStage).toBe("new");
    expect(stageLogs[0].toStage).toBe("following");
    expect(stageLogs[0].reason).toBe("首次跟进自动推进");
    expect(stageLogs[0].createdById).toBe(a.id);

    const stageAudit = await prisma.auditLog.findFirst({
      where: {
        action: "customer.stage.change",
        targetId: customer.id.toString(),
      },
    });

    expect(stageAudit).not.toBeNull();
    expect(stageAudit?.details).toMatchObject({
      fromStage: "new",
      toStage: "following",
      auto: true,
    });
  });

  it("跟进记录人必须是当前登录用户", async () => {
    const a = await createSales();

    const customer = await createCustomer(a.id);

    loginAs(a);

    const followUp = await createCustomerFollowUp(
      customer.id.toString(),
      {
        method: "wechat",
        content: "添加微信沟通",
        nextFollowAt: "",
      },
      actorOf(a),
    );

    expect(followUp.createdById).toBe(a.id);

    const saved = await prisma.customerFollowUp.findUniqueOrThrow({
      where: {
        id: followUp.id,
      },
    });

    expect(saved.createdById).toBe(a.id);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "customer.follow_up.create",
        targetId: customer.id.toString(),
      },
    });

    expect(audit?.actorId).toBe(a.id);
    expect(audit?.actorName).toBe(a.name);
  });

  it("下次跟进时间留空时清空客户原有计划", async () => {
    const a = await createSales();

    const customer = await createCustomer(a.id, {
      nextFollowAt: new Date("2026-12-31T02:00:00.000Z"),
    });

    loginAs(a);

    await createCustomerFollowUp(
      customer.id.toString(),
      {
        method: "phone",
        content: "客户暂不需要继续跟进",
        nextFollowAt: "",
      },
      actorOf(a),
    );

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(saved.nextFollowAt).toBeNull();
  });

  it("存在跟进记录时不能删除客户", async () => {
    const a = await createSales({
      permissions: ["customer:read", "customer:delete"],
    });

    const customer = await createCustomer(a.id);

    await prisma.customerFollowUp.create({
      data: {
        customerId: customer.id,
        method: "phone",
        content: "已有跟进",
        createdById: a.id,
      },
    });

    loginAs(a);

    await expect(
      deleteCustomer(customer.id.toString(), actorOf(a)),
    ).rejects.toThrow(CustomerHasFollowUpsError);

    const saved = await prisma.customer.findUnique({
      where: {
        id: customer.id,
      },
    });

    expect(saved).not.toBeNull();
  });

  it("存在阶段变更记录时不能删除客户", async () => {
    const a = await createSales({
      permissions: ["customer:read", "customer:delete"],
    });

    const customer = await createCustomer(a.id, {
      stage: "following",
    });

    await prisma.customerStageLog.create({
      data: {
        customerId: customer.id,
        fromStage: "new",
        toStage: "following",
        createdById: a.id,
      },
    });

    loginAs(a);

    await expect(
      deleteCustomer(customer.id.toString(), actorOf(a)),
    ).rejects.toThrow(CustomerHasStageLogsError);

    const saved = await prisma.customer.findUnique({
      where: {
        id: customer.id,
      },
    });

    expect(saved).not.toBeNull();
  });

  it("两人同时修改同一客户阶段时只能成功一条并只留下一条历史", async () => {
    const a = await createSales({
      scope: "ALL",
    });

    const b = await createSales({
      scope: "ALL",
    });

    const customer = await createCustomer(a.id);

    loginAs(a);

    const results = await Promise.allSettled([
      changeCustomerStage(
        {
          customerId: customer.id.toString(),
          toStage: "following",
        },
        actorOf(a),
      ),
      changeCustomerStage(
        {
          customerId: customer.id.toString(),
          toStage: "lost",
          reason: "价格原因",
        },
        actorOf(b),
      ),
    ]);

    const fulfilled = results.filter((item) => item.status === "fulfilled");
    const rejected = results.filter((item) => item.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(["following", "lost"]).toContain(saved.stage);

    const stageLogs = await prisma.customerStageLog.findMany({
      where: {
        customerId: customer.id,
      },
    });

    expect(stageLogs).toHaveLength(1);
    expect(stageLogs[0].fromStage).toBe("new");
    expect(stageLogs[0].toStage).toBe(saved.stage);

    const stageAuditCount = await prisma.auditLog.count({
      where: {
        action: "customer.stage.change",
        targetId: customer.id.toString(),
      },
    });

    expect(stageAuditCount).toBe(1);
  });

  it("审计日志写入失败时客户阶段和阶段历史必须回滚", async () => {
    const a = await createSales();

    const customer = await createCustomer(a.id);

    loginAs(a);

    // 通过触发器让审计日志写入失败，验证事务回滚
    await prisma.$executeRawUnsafe(`
      CREATE OR REPLACE FUNCTION fail_audit_log_insert() RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'forced audit failure';
      END;
      $$ LANGUAGE plpgsql;
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER fail_audit_log_insert_trigger
      BEFORE INSERT ON "AuditLog"
      FOR EACH ROW EXECUTE FUNCTION fail_audit_log_insert();
    `);

    try {
      await expect(
        changeCustomerStage(
          {
            customerId: customer.id.toString(),
            toStage: "following",
          },
          actorOf(a),
        ),
      ).rejects.toThrow(/forced audit failure/);
    } finally {
      await prisma.$executeRawUnsafe(`
        DROP TRIGGER IF EXISTS fail_audit_log_insert_trigger ON "AuditLog";
      `);

      await prisma.$executeRawUnsafe(`
        DROP FUNCTION IF EXISTS fail_audit_log_insert();
      `);
    }

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(saved.stage).toBe("new");

    const stageLogCount = await prisma.customerStageLog.count({
      where: {
        customerId: customer.id,
      },
    });

    expect(stageLogCount).toBe(0);

    const auditCount = await prisma.auditLog.count();

    expect(auditCount).toBe(0);
  });
});
