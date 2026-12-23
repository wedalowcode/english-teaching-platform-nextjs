import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { requireUser } from "@/features/auth/session";
import { prisma } from "@/lib/prisma";

import { isPermissionCode } from "./constants";

import type { PermissionCode } from "./constants";

export const SUPER_ADMIN = "super_admin";

// 获取当前登录用户的授权信息
export const getAccess = cache(async () => {
  // 确认用户已经登录且账号处于启用状态
  const user = await requireUser();

  const rows = await prisma.userRole.findMany({
    where: {
      userId: user.id,
    },
    select: {
      role: {
        select: {
          code: true,
          permissions: {
            select: {
              permission: true,
            },
          },
        },
      },
    },
  });

  const isSuperAdmin = rows.some(
    (item) => item.role.code === SUPER_ADMIN,
  );

  // 多个角色的权限取并集
  // 过滤数据库中可能存在的无效权限编码
  const permissions = [
    ...new Set(
      rows.flatMap((item) =>
        item.role.permissions
          .map((permission) => permission.permission)
          .filter(isPermissionCode),
      ),
    ),
  ];

  return {
    user,
    isSuperAdmin,
    permissions,
  };
});

// 判断当前用户是否拥有指定权限
export async function can(code: PermissionCode) {
  const access = await getAccess();

  return (
    access.isSuperAdmin ||
    access.permissions.includes(code)
  );
}

// 页面和查询函数使用：无权访问时跳转
export async function requirePermission(
  code: PermissionCode,
) {
  if (!(await can(code))) {
    redirect("/forbidden");
  }
}

// 写操作使用：无权执行时抛出业务异常
export class PermissionDeniedError extends Error {
  constructor() {
    super("无权执行此操作");
    this.name = "PermissionDeniedError";
  }
}

export async function assertPermission(
  code: PermissionCode,
) {
  if (!(await can(code))) {
    throw new PermissionDeniedError();
  }
}

// 判断目标权限是否全部处于操作者权限范围内
export function hasPermissionScope(
  actorPermissions: PermissionCode[],
  targetPermissions: string[],
) {
  const actorSet = new Set(actorPermissions);

  return targetPermissions
    .filter(isPermissionCode)
    .every((code) => actorSet.has(code));
}