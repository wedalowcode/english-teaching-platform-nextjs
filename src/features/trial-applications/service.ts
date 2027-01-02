import "server-only";

import { Prisma } from "@/generated/prisma/client";

import { paginate } from "@/lib/paginate";
import { prisma } from "@/lib/prisma";

import {
  can,
  getAccess,
  requirePermission,
} from "@/features/permissions/access";

import type { TrialApplicationListParams } from "./schema";

import type { TrialApplicationListRow } from "./types";

// 查询试听申请列表
export async function listTrialApplications(
  params: TrialApplicationListParams,
) {
  // 必须拥有查看试听申请权限
  await requirePermission("trial_application:read");

  const { q, status, sort, order } = params;

  // 判断当前用户是否可以查看全部申请
  const readAll = await can("trial_application:read_all");

  // 获取当前用户
  const access = await getAccess();

  // 构造查询条件
  const where: Prisma.TrialApplicationWhereInput = {};

  // 代理只能查看自己提交的申请
  if (!readAll) {
    where.createdById = access.user.id;
  }

  // 关键词搜索
  const like = { contains: q, mode: "insensitive" as const };

  if (q) {
    where.OR = [
      { studentName: like },
      { studentGrade: like },
      { customer: { name: like } },
      { customer: { phone: like } },
      { createdBy: { name: like } },
    ];
  }

  // 按申请状态筛选
  if (status) {
    where.status = status;
  }

  // 主排序字段 + id 作为第二排序字段
  const orderBy = {
    [sort]: order,
  } as Prisma.TrialApplicationOrderByWithRelationInput;

  // 查询当前页数据和总记录数
  const { items: applications, total } = await paginate(
    params,
    (range) =>
      prisma.trialApplication.findMany({
        where,
        orderBy: [orderBy, { id: "desc" }],
        ...range,

        // 只返回列表需要的字段
        select: {
          id: true,
          studentName: true,
          studentGrade: true,
          preferredTime: true,
          remark: true,
          status: true,
          createdById: true,
          createdAt: true,

          // 关联客户
          customer: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },

          // 申请人
          createdBy: {
            select: {
              name: true,
            },
          },
        },
      }),
    prisma.trialApplication.count({
      where,
    }),
  );

  // 转换为客户端列表数据
  const rows: TrialApplicationListRow[] = applications.map(
    (application) => ({
      id: application.id.toString(),

      customerId: application.customer.id.toString(),
      customerName: application.customer.name,
      customerPhone: application.customer.phone,

      studentName: application.studentName,
      studentGrade: application.studentGrade,

      preferredTime: application.preferredTime,
      remark: application.remark,

      // 数据库状态直接映射，不将未知状态伪装成待处理
      status: application.status as TrialApplicationListRow["status"],

      createdById: application.createdById,
      createdByName: application.createdBy.name,

      createdAt: application.createdAt,
    }),
  );

  return {
    rows,
    total,
  };
}