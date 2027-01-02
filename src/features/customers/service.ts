import "server-only";

import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";

import {
  assertPermission,
  getAccess,
  requirePermission,
} from "@/features/permissions/access";

import { getDataScope } from "@/features/permissions/data-scope";

import { writeAuditLog } from "@/features/audit/service";

import type { AuditActor } from "@/features/audit/types";

import { CustomerHasAttachmentsError } from "@/features/files/errors";

import type {
  ChangeCustomerStageValues,
  CreateCustomerFollowUpValues,
  CreateCustomerValues,
  CustomerOwnerSearchParams,
  CustomerListParams,
  UpdateCustomerValues,
  CreateTrialApplicationValues,
} from "./schema";

import type {
  CustomerFollowUpListRow,
  CustomerListRow,
  CustomerOwnerOption,
  CustomerStageLogRow,
} from "./types";

import {
  CustomerOwnerScopeError,
  CustomerOwnerUnavailableError,
  CustomerNotFoundError,
  CustomerLostError,
  CustomerHasFollowUpsError,
  CustomerHasStageLogsError,
  CustomerStageTransitionError,
  CustomerHasTrialApplicationsError,
  TrialApplicationPendingError,
} from "./errors";

import {
  CUSTOMER_SOURCE_LABELS,
  CUSTOMER_STAGE_TRANSITIONS,
  type CustomerStage,
} from "./constants";

function getBeijingDayRange() {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
  }).format(new Date());

  const start = new Date(`${day}T00:00:00+08:00`);

  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  return {
    start,
    end,
  };
}
// 获取客户数据范围查询条件
export async function getCustomerScopeWhere() {
  // 获取当前用户的数据范围
  const dataScope = await getDataScope("customer", "customer:read");

  // 全部数据不需要增加负责人过滤条件
  if (dataScope === "ALL") {
    return {};
  }

  // 仅本人数据
  const access = await getAccess();

  return {
    ownerId: access.user.id,
  };
}

// 排序字段映射
function getOrderBy(
  sort: CustomerListParams["sort"],
  order: CustomerListParams["order"],
): Prisma.CustomerOrderByWithRelationInput {
  switch (sort) {
    case "name":
      return {
        name: order,
      };
    case "lastFollowAt":
      return {
        lastFollowAt: {
          sort: order,
          nulls: "last",
        },
      };

    case "nextFollowAt":
      return {
        nextFollowAt: {
          sort: order,
          nulls: "last",
        },
      };
    case "createdAt":
    default:
      return {
        createdAt: order,
      };
  }
}

// 查询客户列表
export async function listCustomers(params: CustomerListParams) {
  // 检查客户查看权限
  await requirePermission("customer:read");

  const { page, pageSize, q, sort, order } = params;

  // 获取当前用户的数据范围条件
  const scopeWhere = await getCustomerScopeWhere();

  // 构造查询条件
  const where: Prisma.CustomerWhereInput = {
    ...scopeWhere,
  };

  if (q) {
    // 根据中文名称或来源编码匹配来源
    const sourceCodes = Object.entries(CUSTOMER_SOURCE_LABELS)
      .filter(([code, label]) => {
        return (
          code.toLowerCase().includes(q.toLowerCase()) || label.includes(q)
        );
      })
      .map(([code]) => code);

    where.OR = [
      {
        name: {
          contains: q,
          mode: "insensitive",
        },
      },
      {
        phone: {
          contains: q,
          mode: "insensitive",
        },
      },
      ...(sourceCodes.length > 0
        ? [
            {
              source: {
                in: sourceCodes,
              },
            },
          ]
        : []),
    ];
  }
  if (params.followUp === "today") {
    const { end } = getBeijingDayRange();

    where.nextFollowAt = {
      not: null,
      lt: end,
    };
  }

  if (params.stage) {
    where.stage = params.stage;
  }
  // 查询列表和总记录数
  const [rows, total] = await prisma.$transaction([
    prisma.customer.findMany({
      where,

      orderBy: [
        getOrderBy(sort, order),
        {
          id: "desc",
        },
      ],

      skip: (page - 1) * pageSize,

      take: pageSize,

      select: {
        id: true,
        name: true,
        phone: true,
        source: true,
        createdAt: true,
        updatedAt: true,
        lastFollowAt: true,
        nextFollowAt: true,
        // 查询负责人姓名
        ownerId: true,
        stage: true,
        owner: {
          select: {
            name: true,
            phone: true,
          },
        },
        // 客户创建人
        createdBy: {
          select: {
            name: true,
          },
        },
      },
    }),

    prisma.customer.count({
      where,
    }),
  ]);

  return {
    rows: rows.map((row) => ({
      id: row.id.toString(),
      name: row.name,
      phone: row.phone,
      source: row.source,
      ownerId: row.ownerId,
      ownerName: row.owner?.name ?? null,
      ownerPhone: row.owner?.phone ?? null,
      createdByName: row.createdBy?.name ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      lastFollowAt: row.lastFollowAt,
      nextFollowAt: row.nextFollowAt,
      stage: row.stage as CustomerStage,
    })) satisfies CustomerListRow[],

    total,

    page,

    pageSize,

    pageCount: Math.ceil(total / pageSize),
  };
}

// 搜索可作为客户负责人的用户
export async function searchCustomerOwners(
  params: CustomerOwnerSearchParams,
  permission: "customer:create" | "customer:update" = "customer:create",
): Promise<CustomerOwnerOption[]> {
  await assertPermission(permission);

  // 获取当前用户
  const access = await getAccess();

  // 获取客户数据范围
  const dataScope = await getDataScope("customer", "customer:read");

  // 构造查询条件
  const where: Prisma.UserWhereInput = {
    status: "active",
  };

  // 只有 ALL 范围可以选择其他用户
  if (dataScope !== "ALL") {
    where.id = access.user.id;
  }

  // 根据姓名或手机号搜索
  if (params.q) {
    where.OR = [
      {
        name: {
          contains: params.q,
          mode: "insensitive",
        },
      },
      {
        phone: {
          contains: params.q,
        },
      },
    ];
  }

  const users = await prisma.user.findMany({
    where,

    orderBy: {
      name: "asc",
    },

    take: 10,

    select: {
      id: true,
      name: true,
      phone: true,
    },
  });

  return users;
}

// 创建客户
export async function createCustomer(
  values: CreateCustomerValues,
  actor: AuditActor,
) {
  // 必须拥有新增客户权限
  await assertPermission("customer:create");

  // 获取当前用户
  const access = await getAccess();

  // 获取客户数据范围
  const dataScope = await getDataScope("customer", "customer:read");

  // SELF 范围不能把客户分配给其他人
  if (dataScope !== "ALL" && values.ownerId !== access.user.id) {
    throw new CustomerOwnerScopeError();
  }

  // 清理电话号码中的空格
  const phone = values.phone.replace(/\s+/g, "");

  // 客户数据和审计日志放在同一个事务中
  return prisma.$transaction(async (tx) => {
    // 再次检查负责人是否存在且处于启用状态
    const owner = await tx.user.findFirst({
      where: {
        id: values.ownerId,
        status: "active",
      },

      select: {
        id: true,
        name: true,
      },
    });

    if (!owner) {
      throw new CustomerOwnerUnavailableError();
    }

    // 创建客户
    const customer = await tx.customer.create({
      data: {
        name: values.name,
        phone,
        source: values.source,

        // 当前负责人
        ownerId: owner.id,

        // 当前操作人是创建人
        createdById: actor.id,
      },
    });

    // 写入审计日志
    await writeAuditLog(tx, actor, {
      action: "customer.create",
      targetType: "customer",
      targetId: customer.id.toString(),
      targetLabel: customer.name,
      details: {
        ownerId: owner.id,
        ownerName: owner.name,
      },
    });

    return customer;
  });
}

// 修改客户
export async function updateCustomer(
  customerId: string,
  values: UpdateCustomerValues,
  actor: AuditActor,
) {
  // 必须拥有修改客户权限
  await assertPermission("customer:update");

  // 获取当前用户
  const access = await getAccess();

  // 获取客户数据范围
  const dataScope = await getDataScope("customer", "customer:read");

  // SELF 范围不能把客户分配给其他人
  if (dataScope !== "ALL" && values.ownerId !== access.user.id) {
    throw new CustomerOwnerScopeError();
  }

  // 清理电话号码中的空格
  const phone = values.phone.replace(/\s+/g, "");

  await prisma.$transaction(
    async (tx) => {
      // 查询客户，并检查数据范围
      const before = await tx.customer.findFirst({
        where: {
          id: BigInt(customerId),
          ...(await getCustomerScopeWhere()),
        },
        select: {
          id: true,
          name: true,
          phone: true,
          source: true,
          ownerId: true,
        },
      });

      if (!before) {
        throw new CustomerNotFoundError();
      }

      // 检查负责人是否存在且已启用
      const owner = await tx.user.findFirst({
        where: {
          id: values.ownerId,
          status: "active",
        },
        select: {
          id: true,
          name: true,
        },
      });

      if (!owner) {
        throw new CustomerOwnerUnavailableError();
      }

      const after = {
        name: values.name,
        phone,
        source: values.source,
        ownerId: owner.id,
      };

      // 找出发生变化的字段
      const changed = (["name", "phone", "source", "ownerId"] as const).filter(
        (key) => before[key] !== after[key],
      );

      // 没有变化，不需要更新和记录审计
      if (changed.length === 0) {
        return;
      }

      // 更新客户
      await tx.customer.update({
        where: {
          id: before.id,
        },
        data: after,
      });

      // 写入审计日志
      await writeAuditLog(tx, actor, {
        action: "customer.update",
        targetType: "customer",
        targetId: before.id.toString(),
        targetLabel: after.name,
        details: {
          changed,
          before: {
            name: before.name,
            phone: before.phone,
            source: before.source,
            ownerId: before.ownerId,
          },
          after: {
            name: after.name,
            phone: after.phone,
            source: after.source,
            ownerId: after.ownerId,
          },
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 删除客户
export async function deleteCustomer(customerId: string, actor: AuditActor) {
  // 必须拥有删除客户权限
  await assertPermission("customer:delete");

  // 获取当前用户的数据范围
  const scopeWhere = await getCustomerScopeWhere();

  // 客户删除和审计日志放在同一个事务中
  await prisma.$transaction(
    async (tx) => {
      // 查询客户，并检查数据范围
      const customer = await tx.customer.findFirst({
        where: {
          id: BigInt(customerId),
          ...scopeWhere,
        },
        select: {
          id: true,
          name: true,
          phone: true,
          source: true,
          ownerId: true,
          createdById: true,
        },
      });

      if (!customer) {
        throw new CustomerNotFoundError();
      }

      // 检查客户是否存在跟进记录
      const followUpCount = await tx.customerFollowUp.count({
        where: {
          customerId: customer.id,
        },
      });

      if (followUpCount > 0) {
        throw new CustomerHasFollowUpsError();
      }

      // 检查客户是否存在阶段变更记录
      const stageLogCount = await tx.customerStageLog.count({
        where: {
          customerId: customer.id,
        },
      });

      if (stageLogCount > 0) {
        throw new CustomerHasStageLogsError();
      }

      // 检查客户是否存在尚未删除的附件
      const attachmentCount = await tx.attachment.count({
        where: {
          resourceType: "customer",
          resourceId: customer.id.toString(),
          deletedAt: null,
        },
      });

      if (attachmentCount > 0) {
        throw new CustomerHasAttachmentsError();
      }
      // 检查试听申请
      const applicationCount = await tx.trialApplication.count({
        where: {
          customerId: customer.id,
        },
      });

      if (applicationCount > 0) {
        throw new CustomerHasTrialApplicationsError();
      }
      // 删除客户
      await tx.customer.delete({
        where: {
          id: customer.id,
        },
      });

      // 写入审计日志
      await writeAuditLog(tx, actor, {
        action: "customer.delete",
        targetType: "customer",
        targetId: customer.id.toString(),
        targetLabel: customer.name,
        details: {
          operation: "physical_delete",
          snapshot: {
            name: customer.name,
            phone: customer.phone,
            source: customer.source,
            ownerId: customer.ownerId,
            createdById: customer.createdById,
          },
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

export async function listCustomerFollowUps(customerId: string) {
  await assertPermission("customer:read");

  const scopeWhere = await getCustomerScopeWhere();

  const customer = await prisma.customer.findFirst({
    where: {
      id: BigInt(customerId),
      ...scopeWhere,
    },
    select: {
      id: true,
    },
  });

  if (!customer) {
    throw new CustomerNotFoundError();
  }

  const rows = await prisma.customerFollowUp.findMany({
    where: {
      customerId: customer.id,
    },
    orderBy: [
      {
        createdAt: "desc",
      },
      {
        id: "desc",
      },
    ],
    select: {
      id: true,
      method: true,
      content: true,
      nextFollowAt: true,
      createdAt: true,
      createdBy: {
        select: {
          name: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id.toString(),
    method: row.method,
    content: row.content,
    nextFollowAt: row.nextFollowAt,
    createdAt: row.createdAt,
    createdByName: row.createdBy.name,
  })) satisfies CustomerFollowUpListRow[];
}

// 新增客户跟进记录
export async function createCustomerFollowUp(
  customerId: string,
  values: CreateCustomerFollowUpValues,
  actor: AuditActor,
) {
  await assertPermission("customer:follow");

  const scopeWhere = await getCustomerScopeWhere();

  return prisma.$transaction(
    async (tx) => {
      // 查询客户时额外带上当前阶段
      const customer = await tx.customer.findFirst({
        where: {
          id: BigInt(customerId),
          ...scopeWhere,
        },
        select: {
          id: true,
          name: true,
          stage: true,
        },
      });

      if (!customer) {
        throw new CustomerNotFoundError();
      }

      const followUp = await tx.customerFollowUp.create({
        data: {
          customerId: customer.id,
          method: values.method,
          content: values.content,
          nextFollowAt: values.nextFollowAt
            ? new Date(values.nextFollowAt)
            : null,
          createdById: actor.id,
        },
      });

      await tx.customer.update({
        where: {
          id: customer.id,
        },
        data: {
          // 直接使用本次记录的创建时间
          lastFollowAt: followUp.createdAt,

          // 没有下次跟进时间时，清空旧值
          nextFollowAt: followUp.nextFollowAt,
        },
      });

      // 首次跟进时，自动把新线索推进到跟进中
      if (customer.stage === "new") {
        const result = await tx.customer.updateMany({
          where: {
            id: customer.id,
            stage: "new",
          },
          data: {
            stage: "following",
            stageChangedAt: followUp.createdAt,
          },
        });

        // 只有真正更新成功时才记录阶段历史和审计日志
        if (result.count === 1) {
          await tx.customerStageLog.create({
            data: {
              customerId: customer.id,
              fromStage: "new",
              toStage: "following",
              reason: "首次跟进自动推进",
              createdById: actor.id,
            },
          });

          await writeAuditLog(tx, actor, {
            action: "customer.stage.change",
            targetType: "customer",
            targetId: customer.id.toString(),
            targetLabel: customer.name,
            details: {
              fromStage: "new",
              toStage: "following",
              auto: true,
            },
          });
        }
      }

      await writeAuditLog(tx, actor, {
        action: "customer.follow_up.create",
        targetType: "customer",
        targetId: customer.id.toString(),
        targetLabel: customer.name,
        details: {
          followUpId: followUp.id.toString(),
          method: followUp.method,
          nextFollowAt: followUp.nextFollowAt?.toISOString() ?? null,
        },
      });

      return followUp;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 变更客户阶段
export async function changeCustomerStage(
  values: ChangeCustomerStageValues,
  actor: AuditActor,
) {
  // 阶段变更沿用新增跟进记录的权限
  await assertPermission("customer:follow");

  // 获取当前用户的数据范围条件
  const scopeWhere = await getCustomerScopeWhere();

  await prisma.$transaction(
    async (tx) => {
      // 查询客户当前阶段，并检查数据范围
      const customer = await tx.customer.findFirst({
        where: {
          id: BigInt(values.customerId),
          ...scopeWhere,
        },
        select: {
          id: true,
          name: true,
          stage: true,
        },
      });

      if (!customer) {
        throw new CustomerNotFoundError();
      }

      const fromStage = customer.stage as CustomerStage;

      // 校验阶段流转规则，不能只依赖前端隐藏按钮
      if (!CUSTOMER_STAGE_TRANSITIONS[fromStage]?.includes(values.toStage)) {
        throw new CustomerStageTransitionError("当前阶段不允许变更为目标阶段");
      }

      const reason = values.reason?.trim() || null;

      // 使用原阶段作为更新条件，防止并发覆盖
      const result = await tx.customer.updateMany({
        where: {
          id: customer.id,
          stage: customer.stage,
        },
        data: {
          stage: values.toStage,
          stageChangedAt: new Date(),
          ...((values.toStage === "lost" || values.toStage === "enrolled") && {
            nextFollowAt: null,
          }),
        },
      });

      if (result.count !== 1) {
        throw new CustomerStageTransitionError(
          "客户阶段已发生变化，请刷新后重试",
        );
      }

      // 写入阶段变更历史
      await tx.customerStageLog.create({
        data: {
          customerId: customer.id,
          fromStage,
          toStage: values.toStage,
          reason,
          createdById: actor.id,
        },
      });

      // 写入审计日志
      await writeAuditLog(tx, actor, {
        action: "customer.stage.change",
        targetType: "customer",
        targetId: customer.id.toString(),
        targetLabel: customer.name,
        details: {
          fromStage,
          toStage: values.toStage,
          reason,
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 查询客户当前阶段与阶段变更历史
export async function listCustomerStageLogs(customerId: string) {
  await assertPermission("customer:read");

  const scopeWhere = await getCustomerScopeWhere();

  // 先查询客户，校验数据范围并获取最新阶段
  const customer = await prisma.customer.findFirst({
    where: {
      id: BigInt(customerId),
      ...scopeWhere,
    },
    select: {
      id: true,
      stage: true,
    },
  });

  if (!customer) {
    throw new CustomerNotFoundError();
  }

  const rows = await prisma.customerStageLog.findMany({
    where: {
      customerId: customer.id,
    },
    orderBy: [
      {
        createdAt: "desc",
      },
      {
        id: "desc",
      },
    ],
    select: {
      id: true,
      fromStage: true,
      toStage: true,
      reason: true,
      createdById: true,
      createdAt: true,
    },
  });

  return {
    stage: customer.stage as CustomerStage,
    rows: rows.map((row) => ({
      id: row.id.toString(),
      fromStage: row.fromStage as CustomerStage,
      toStage: row.toStage as CustomerStage,
      reason: row.reason,
      createdById: row.createdById,
      createdAt: row.createdAt,
    })) satisfies CustomerStageLogRow[],
  };
}

// 创建试听申请
export async function createTrialApplication(
  customerId: string,
  values: CreateTrialApplicationValues,
  actor: AuditActor,
) {
  // 必须拥有提交试听申请权限
  await assertPermission("customer:apply_trial");

  // 申请记录和审计日志放在同一个事务中
  return prisma.$transaction(
    async (tx) => {
      // 查询客户，同时检查当前用户的数据范围
      const customer = await tx.customer.findFirst({
        where: {
          id: BigInt(customerId),
          // 只能为本人负责的客户提交试听申请
          ownerId: actor.id,
        },
        select: {
          id: true,
          name: true,
          stage: true,
        },
      });

      if (!customer) {
        throw new CustomerNotFoundError();
      }

      // 已流失客户需要先重新激活
      if (customer.stage === "lost") {
        throw new CustomerLostError();
      }

      // 检查是否已经存在相同学生的待处理或办理中申请
      const pending = await tx.trialApplication.findFirst({
        where: {
          customerId: customer.id,
          studentName: values.studentName,
          status: {
            in: ["pending", "processing"],
          },
        },
        select: {
          id: true,
        },
      });

      if (pending) {
        throw new TrialApplicationPendingError();
      }

      // 创建试听申请
      const application = await tx.trialApplication.create({
        data: {
          customerId: customer.id,
          studentName: values.studentName,
          studentGrade: values.studentGrade,
          preferredTime: values.preferredTime,
          remark: values.remark || null,
          status: "pending",
          createdById: actor.id,
        },
      });

      // 写入审计日志
      await writeAuditLog(tx, actor, {
        action: "customer.apply_trial",
        targetType: "trial_application",
        targetId: application.id.toString(),
        targetLabel: `${customer.name} - ${application.studentName}`,
        details: {
          customerId: customer.id.toString(),
          customerName: customer.name,
          studentName: application.studentName,
          studentGrade: application.studentGrade,
          preferredTime: application.preferredTime,
          status: application.status,
        },
      });

      return application;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 搜索当前用户负责的客户，用于提交试听申请
export async function searchTrialApplicationCustomers(
  params: CustomerOwnerSearchParams,
): Promise<CustomerOwnerOption[]> {
  // 必须拥有提交试听申请权限
  await assertPermission("customer:apply_trial");

  // 获取当前登录用户
  const access = await getAccess();

  // 只查询当前用户负责且未流失的客户
  const where: Prisma.CustomerWhereInput = {
    ownerId: access.user.id,
    stage: {
      not: "lost",
    },
  };

  // 根据客户姓名或手机号搜索
  if (params.q) {
    where.OR = [
      {
        name: {
          contains: params.q,
          mode: "insensitive",
        },
      },
      {
        phone: {
          contains: params.q,
        },
      },
    ];
  }

  const customers = await prisma.customer.findMany({
    where,

    orderBy: {
      name: "asc",
    },

    // 搜索结果最多返回10条
    take: 10,

    select: {
      id: true,
      name: true,
      phone: true,
    },
  });

  return customers.map((customer) => ({
    id: customer.id.toString(),
    name: customer.name,
    phone: customer.phone,
  }));
}
