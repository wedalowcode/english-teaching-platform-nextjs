import "server-only";

import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";

import {
  getAccess,
  requirePermission,
} from "@/features/permissions/access";

import { getDataScope } from "@/features/permissions/data-scope";

import type { CustomerListParams } from "./schema";

import type { CustomerListRow } from "./types";

import {
  CUSTOMER_SOURCE_LABELS,
} from "./constants";

// 获取客户数据范围查询条件
export async function getCustomerScopeWhere() {
  // 获取当前用户的数据范围
  const dataScope = await getDataScope(
    "customer",
    "customer:read",
  );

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

    case "createdAt":
    default:
      return {
        createdAt: order,
      };
  }
}

// 查询客户列表
export async function listCustomers(
  params: CustomerListParams,
) {
  // 检查客户查看权限
  await requirePermission("customer:read");

  const {
    page,
    pageSize,
    q,
    sort,
    order,
  } = params;

  // 获取当前用户的数据范围条件
  const scopeWhere = await getCustomerScopeWhere();

  // 构造查询条件
  const where: Prisma.CustomerWhereInput = {
    ...scopeWhere,
  };

  if (q) {
    // 根据中文名称或来源编码匹配来源
    const sourceCodes = Object.entries(
      CUSTOMER_SOURCE_LABELS,
    )
      .filter(([code, label]) => {
        return (
          code.toLowerCase().includes(q.toLowerCase()) ||
          label.includes(q)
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

        // 查询负责人姓名
        owner: {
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
      ownerName: row.owner?.name ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    })) satisfies CustomerListRow[],

    total,

    page,

    pageSize,

    pageCount: Math.ceil(total / pageSize),
  };
}