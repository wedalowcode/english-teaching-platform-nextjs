import "server-only";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/features/auth/session";

import type { Prisma } from "@/generated/prisma/client";

import type { UserListParams } from "./schema";

// 用户列表单条数据
export type UserListRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string | null;
  createdAt: string;
};

// 排序字段映射
function getOrderBy(
  sort: UserListParams["sort"],
  order: UserListParams["order"]
): Prisma.UserOrderByWithRelationInput {
  switch (sort) {
    case "name":
      return { name: order };

    case "email":
      return { email: order };

    case "createdAt":
    default:
      return { createdAt: order };
  }
}

// 查询用户列表
export async function listUsers(params: UserListParams) {
  // 校验当前用户是否已经登录
  await requireUser();

  const { page, pageSize, q, status, sort, order } = params;

  // 构造搜索条件
  const where: Prisma.UserWhereInput = {};

  if (q) {
    where.OR = [
      {
        name: {
          contains: q,
          mode: "insensitive",
        },
      },
      {
        email: {
          contains: q,
          mode: "insensitive",
        },
      },
      {
        phone: {
          contains: q,
        },
      },
    ];
  }

  // 按账号状态筛选
  if (status) {
    where.status = status;
  }

  // 查询当前页数据和总记录数
  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,

      // 主排序字段 + id 作为第二排序字段
      orderBy: [
        getOrderBy(sort, order),
        { id: "asc" },
      ],

      // 跳过前面已经显示的数据
      skip: (page - 1) * pageSize,

      // 当前页最多取多少条
      take: pageSize,

      // 只返回列表需要的字段
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
      },
    }),

    // 获取符合搜索条件的总记录数
    prisma.user.count({
      where,
    }),
  ]);

  // 转换成客户端需要的数据结构
  const rows: UserListRow[] = users.map((user) => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
  }));

  return {
    rows,
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  };
}