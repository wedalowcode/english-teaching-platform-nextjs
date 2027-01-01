import "server-only";

import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";

import { requirePermission } from "@/features/permissions/access";

import type { CoachListParams } from "./schema";

import type { CoachListRow } from "./types";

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