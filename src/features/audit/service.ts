import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type {
  AuditAction,
  AuditActor,
  AuditOutcome,
  AuditLogListRow
} from "./types";
import { prisma } from "@/lib/prisma";

import { requirePermission } from "@/features/permissions/access";

import type { AuditLogListParams } from "./schema";

type AuditEntry = {
  action: AuditAction;
  outcome?: AuditOutcome;
  targetType: string;
  targetId: string;
  targetLabel?: string;
  details?: Prisma.InputJsonValue;
};

export function writeAuditLog(
  tx: Prisma.TransactionClient,
  actor: AuditActor,
  entry: AuditEntry
) {
  return tx.auditLog.create({
    data: {
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: actor.email,
      ip: actor.ip,
      userAgent: actor.userAgent,

      action: entry.action,
      outcome: entry.outcome ?? "success",
      targetType: entry.targetType,
      targetId: entry.targetId,
      targetLabel: entry.targetLabel,
      details: entry.details,
    },
  });
}

// 将日期转换为北京时间当天的起始时间
function getStartOfDay(value: string) {
  return new Date(`${value}T00:00:00+08:00`);
}

// 获取结束日期的下一天起始时间
function getNextDay(value: string) {
  const date = getStartOfDay(value);

  date.setDate(date.getDate() + 1);

  return date;
}

// 查询审计日志列表
export async function listAuditLogs(
  params: AuditLogListParams,
) {
  // 必须拥有查看审计日志权限
  await requirePermission("audit:read");

  const {
    page,
    pageSize,
    q,
    action,
    outcome,
    startDate,
    endDate,
  } = params;

  // 构造查询条件
  const where: Prisma.AuditLogWhereInput = {};

  // 按操作人、操作对象搜索
  if (q) {
    where.OR = [
      {
        actorName: {
          contains: q,
          mode: "insensitive",
        },
      },
      {
        actorEmail: {
          contains: q,
          mode: "insensitive",
        },
      },
      {
        targetLabel: {
          contains: q,
          mode: "insensitive",
        },
      },
      {
        targetId: {
          contains: q,
          mode: "insensitive",
        },
      },
    ];
  }

  // 按操作类型筛选
  if (action) {
    where.action = action;
  }

  // 按操作结果筛选
  if (outcome) {
    where.outcome = outcome;
  }

  // 按日期范围筛选
  if (startDate || endDate) {
    where.createdAt = {
      ...(startDate
        ? {
            gte: getStartOfDay(startDate),
          }
        : {}),

      ...(endDate
        ? {
            lt: getNextDay(endDate),
          }
        : {}),
    };
  }

  // 查询当前页数据和总记录数
  const [rows, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,

      // 最新操作排在前面
      orderBy: [
        {
          createdAt: "desc",
        },
        {
          id: "desc",
        },
      ],

      skip: (page - 1) * pageSize,

      take: pageSize,

      select: {
        id: true,
        createdAt: true,

        actorId: true,
        actorName: true,
        actorEmail: true,

        action: true,
        outcome: true,

        targetType: true,
        targetId: true,
        targetLabel: true,

        ip: true,
      },
    }),

    prisma.auditLog.count({
      where,
    }),
  ]);

  return {
    rows: rows.map((row) => ({
      ...row,
      // 数据库存的是字符串，收敛为审计动作和结果枚举类型
      action: row.action as AuditAction,
      outcome: row.outcome as AuditOutcome,
    })) satisfies AuditLogListRow[],
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  };
}