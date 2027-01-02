import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";

// 通用分页查询：在同一个事务中获取当前页数据和总记录数
export async function paginate<T>(
  { page, pageSize }: { page: number; pageSize: number },
  findMany: (range: { skip: number; take: number }) => Prisma.PrismaPromise<T[]>,
  count: Prisma.PrismaPromise<number>,
) {
  const [items, total] = await prisma.$transaction([
    findMany({ skip: (page - 1) * pageSize, take: pageSize }),
    count,
  ]);

  return { items, total };
}
