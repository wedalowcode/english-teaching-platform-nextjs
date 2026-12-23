import "server-only";

import { prisma } from "@/lib/prisma";

import { getAccess } from "./access";

import type {
  DataResource,
  DataScope,
} from "./data-scope-constants";

// 获取当前用户在指定资源、指定权限下的数据范围
export async function getDataScope(
  resource: DataResource,
  permission: string,
): Promise<DataScope> {
  const access = await getAccess();

  // 超级管理员始终拥有全部数据范围
  if (access.isSuperAdmin) {
    return "ALL";
  }

  // 只查询同时满足以下条件的角色：
  // 1. 当前用户拥有该角色
  // 2. 角色拥有当前操作权限
  // 3. 角色在当前资源下配置为 ALL
  const matched = await prisma.roleDataScope.findFirst({
    where: {
      resource,
      scope: "ALL",
      role: {
        users: {
          some: {
            userId: access.user.id,
          },
        },
        permissions: {
          some: {
            permission,
          },
        },
      },
    },
    select: {
      roleId: true,
    },
  });

  // 只要有一个具备当前权限的角色拥有 ALL，
  // 当前操作的数据范围就是 ALL
  return matched ? "ALL" : "SELF";
}