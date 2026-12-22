import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/features/auth/session";

import type { RoleListParams } from "./schema";
import type { RoleListRow } from "./types";

// 排序字段映射
function getOrderBy(
  sort: RoleListParams["sort"],
  order: RoleListParams["order"]
): Prisma.RoleOrderByWithRelationInput {
  switch (sort) {
    case "name":
      return {
        name: order,
      };

    case "code":
      return {
        code: order,
      };

    case "createdAt":
    default:
      return {
        createdAt: order,
      };
  }
}

// 查询角色列表
export async function listRoles(
  params: RoleListParams
) {
  // 只有管理员可以查询角色列表
  await requireAdmin();

  const {
    page,
    pageSize,
    q,
    sort,
    order,
  } = params;

  // 构造查询条件
  const where: Prisma.RoleWhereInput = {};

  // 按名称或编码搜索
  if (q) {
    where.OR = [
      {
        name: {
          contains: q,
          mode: "insensitive",
        },
      },
      {
        code: {
          contains: q,
          mode: "insensitive",
        },
      },
    ];
  }

  // 查询当前页数据和总记录数
  const [rows, total] = await prisma.$transaction([
    prisma.role.findMany({
      where,

      orderBy: [
        getOrderBy(sort, order),
        {
          id: "asc",
        },
      ],

      skip: (page - 1) * pageSize,

      take: pageSize,

      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        isSystem: true,
        createdAt: true,
      },
    }),

    prisma.role.count({
      where,
    }),
  ]);

  return {
    rows: rows satisfies RoleListRow[],
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  };
}