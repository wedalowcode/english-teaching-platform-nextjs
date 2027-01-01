import "server-only";

import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";

import { requirePermission } from "@/features/permissions/access";

import type { CoachListParams } from "./schema";

import type { CoachListRow } from "./types";
import { hashPassword } from "better-auth/crypto";

import {
  assertPermission,
} from "@/features/permissions/access";

import {
  writeAuditLog,
} from "@/features/audit/service";

import type {
  AuditActor,
} from "@/features/audit/types";

import {
  prismaCode,
} from "@/lib/prisma-error";

import type {
  CreateCoachValues,
} from "./schema";

import {
  CoachAlreadyExistsError,
} from "./errors";
// 排序字段映射
function getOrderBy(
  sort: CoachListParams["sort"],
  order: CoachListParams["order"],
): Prisma.CoachOrderByWithRelationInput {
  switch (sort) {
    case "name":
      return {
        name: order,
      };

    case "createdAt":
    default:
      return {
        createdAt: order,
      };
  }
}

// 查询教练列表
export async function listCoaches(params: CoachListParams) {
  // 必须拥有查看教练权限
  await requirePermission("coach:read");

  const {
    page,
    pageSize,
    q,
    status,
    sort,
    order,
  } = params;

  // 构造查询条件
  const where: Prisma.CoachWhereInput = {};

  // 关键词搜索
  if (q) {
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
        },
      },
      {
        school: {
          contains: q,
          mode: "insensitive",
        },
      },
    ];
  }

  // 按教练状态筛选
  if (status) {
    where.status = status;
  }

  // 查询当前页数据和总记录数
  const [coaches, total] = await prisma.$transaction([
    prisma.coach.findMany({
      where,

      // 主排序字段 + id 作为第二排序字段
      orderBy: [
        getOrderBy(sort, order),
        {
          id: "desc",
        },
      ],

      // 跳过前面已经显示的数据
      skip: (page - 1) * pageSize,

      // 当前页最多取多少条
      take: pageSize,

      // 只返回列表需要的字段
      select: {
        id: true,
        name: true,
        phone: true,
        school: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

    // 获取符合条件的总记录数
    prisma.coach.count({
      where,
    }),
  ]);

  // 转换成客户端需要的数据结构
  const rows: CoachListRow[] = coaches.map((coach) => ({
    ...coach,
    id: coach.id.toString(),
    status:
      coach.status === "active"
        ? "active"
        : "disabled",
  }));

  return {
    rows,
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  };
}

// 创建教练
export async function createCoach(
  values: CreateCoachValues,
  actor: AuditActor,
) {
  // 必须拥有新增教练权限
  await assertPermission("coach:create");

  const {
    name,
    phone,
    email,
    password,
    school,
  } = values;

  // 使用 Better Auth 的密码哈希方法
  const hashedPassword = await hashPassword(password);

  try {
    // 用户、登录凭证、教练档案和审计日志
    // 必须在同一个事务中完成
    return await prisma.$transaction(
      async (tx) => {
        const userId = crypto.randomUUID();

        // 1. 创建系统用户
        await tx.user.create({
          data: {
            id: userId,
            name,
            email,
            phone: phone || null,
            status: "active",
          },
        });

        // 2. 创建 Better Auth credential 账号
        await tx.account.create({
          data: {
            id: crypto.randomUUID(),
            accountId: userId,
            providerId: "credential",
            userId,
            password: hashedPassword,
          },
        });

        // 3. 创建教练业务档案
        const coach = await tx.coach.create({
          data: {
            userId,
            name,
            phone,
            school: school || null,
            status: "active",
          },
        });

        // 4. 记录用户创建审计
        await writeAuditLog(tx, actor, {
          action: "user.create",
          targetType: "user",
          targetId: userId,
          targetLabel: `${name} (${email})`,
          details: {
            operation: "create_user_for_coach",
          },
        });

        // 5. 记录教练创建审计
        await writeAuditLog(tx, actor, {
          action: "coach.create",
          targetType: "coach",
          targetId: coach.id.toString(),
          targetLabel: coach.name,
          details: {
            userId,
            email,
            phone,
            school: coach.school,
          },
        });

        return coach;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  } catch (error) {
    // 邮箱、手机号或其他唯一字段冲突
    if (prismaCode(error) === "P2002") {
      throw new CoachAlreadyExistsError();
    }

    throw error;
  }
}

