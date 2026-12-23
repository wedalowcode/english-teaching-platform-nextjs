import "server-only";

import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import {
  assertPermission,
  getAccess,
  hasPermissionScope,
  requirePermission,
  SUPER_ADMIN,
} from "@/features/permissions/access";

import type {
  CreateRoleValues,
  RoleListParams,
  RoleMemberListParams,
  SaveRolePermissionsValues,
  UpdateRoleValues,
} from "./schema";
import type {
  RoleListRow,
  RoleMemberListRow,
  RoleSelectableUserRow,
  RolePermissionAssignment,
} from "./types";
import type { AuditActor } from "@/features/audit/types";
import { writeAuditLog } from "@/features/audit/service";
import { prismaCode } from "@/lib/prisma-error";
import {
  isPermissionCode,
  PERMISSION_CODES,
} from "@/features/permissions/constants";

import type { PermissionCode } from "@/features/permissions/constants";

import { DATA_SCOPE_RESOURCES } from "@/features/permissions/data-scope-constants";

import {
  CannotGrantPermissionError,
  DisabledUserCannotBeMemberError,
  LastSuperAdminMemberError,
  ProtectedRoleScopeError,
  ProtectedSuperAdminMembersError,
  ProtectedSystemRoleDeleteError,
  ProtectedSystemRoleError,
  ProtectedSystemRolePermissionError,
  RoleCodeAlreadyExistsError,
  RoleHasMembersError,
  RoleNotFoundError,
  CannotGrantDataScopeError,
} from "./errors";

// 排序字段映射
function getOrderBy(
  sort: RoleListParams["sort"],
  order: RoleListParams["order"],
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

// 禁止移除、禁用或删除最后一名启用的超级管理员
export async function assertNotLastActiveSuperAdmin(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const membership = await tx.userRole.findFirst({
    where: {
      userId,
      role: {
        code: SUPER_ADMIN,
      },
    },
    select: {
      user: {
        select: {
          status: true,
        },
      },
    },
  });

  if (!membership) {
    return;
  }

  // 目标账号本身不是启用状态，不会减少启用的超管数量
  if (membership.user.status !== "active") {
    return;
  }

  const activeCount = await tx.userRole.count({
    where: {
      role: {
        code: SUPER_ADMIN,
      },
      user: {
        is: {
          status: "active",
        },
      },
    },
  });

  if (activeCount <= 1) {
    throw new LastSuperAdminMemberError();
  }
}

// 查询角色列表
export async function listRoles(params: RoleListParams) {
  // 必须拥有查看角色权限
  await requirePermission("role:read");

  const { page, pageSize, q, sort, order } = params;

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

// 创建角色
export async function createRole(values: CreateRoleValues, actor: AuditActor) {
  // 必须拥有创建角色权限
  await assertPermission("role:create");

  const { name, code, description } = values;

  // 角色数据和审计日志必须同时成功
  return prisma.$transaction(async (tx) => {
    // 只捕获角色创建操作的唯一约束冲突
    const role = await tx.role
      .create({
        data: {
          name,
          code,
          description: description || null,
          isSystem: false,
        },
      })
      .catch((error: unknown) => {
        if (prismaCode(error) === "P2002") {
          throw new RoleCodeAlreadyExistsError();
        }

        throw error;
      });

    // 写入角色创建审计日志
    await writeAuditLog(tx, actor, {
      action: "role.create",
      targetType: "role",
      targetId: role.id,
      targetLabel: `${role.name} (${role.code})`,
      details: {
        operation: "create_role",
      },
    });

    return role;
  });
}

// 更新角色
export async function updateRole(
  roleId: string,
  values: UpdateRoleValues,
  actor: AuditActor,
) {
  // 必须拥有修改角色权限
  await assertPermission("role:update");

  const { name, description } = values;

  // 角色更新和审计日志必须同时成功
  return prisma.$transaction(async (tx) => {
    // 先查询当前角色
    const currentRole = await tx.role.findUniqueOrThrow({
      where: {
        id: roleId,
      },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        isSystem: true,
      },
    });

    // 系统角色不允许修改
    if (currentRole.isSystem) {
      throw new ProtectedSystemRoleError();
    }

    // 判断是否真的发生了变化
    const changed =
      currentRole.name !== name ||
      (currentRole.description ?? "") !== description;

    // 没有变化，不需要更新数据库和记录审计日志
    if (!changed) {
      return currentRole;
    }

    // 更新角色
    const role = await tx.role.update({
      where: {
        id: roleId,
      },
      data: {
        name,
        description: description || null,
      },
    });

    // 写入角色更新审计日志
    await writeAuditLog(tx, actor, {
      action: "role.update",
      targetType: "role",
      targetId: role.id,
      targetLabel: `${role.name} (${role.code})`,
      details: {
        operation: "update_role",
        before: {
          name: currentRole.name,
          description: currentRole.description,
        },
        after: {
          name: role.name,
          description: role.description,
        },
      },
    });

    return role;
  });
}

// 删除角色
export async function deleteRole(roleId: string, actor: AuditActor) {
  // 必须拥有删除角色权限
  await assertPermission("role:delete");

  return prisma.$transaction(async (tx) => {
    // 删除之前先读取角色信息，作为审计快照
    const role = await tx.role.findUniqueOrThrow({
      where: {
        id: roleId,
      },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        isSystem: true,
      },
    });

    // 系统角色不允许删除
    if (role.isSystem) {
      throw new ProtectedSystemRoleDeleteError();
    }

    // 检查角色是否存在关联成员
    const memberCount = await tx.userRole.count({
      where: {
        roleId,
      },
    });

    if (memberCount > 0) {
      throw new RoleHasMembersError();
    }

    // 删除角色
    await tx.role.delete({
      where: {
        id: roleId,
      },
    });

    // 写入删除审计日志
    await writeAuditLog(tx, actor, {
      action: "role.delete",
      targetType: "role",
      targetId: role.id,
      targetLabel: `${role.name} (${role.code})`,
      details: {
        operation: "physical_delete",
        snapshot: {
          name: role.name,
          code: role.code,
          description: role.description,
          isSystem: role.isSystem,
        },
      },
    });
  });
}

// 查询角色成员
export async function listRoleMembers(
  roleId: string,
  params: RoleMemberListParams,
) {
  // 必须拥有分配用户权限
  await requirePermission("role:assign_users");

  const { page, pageSize, q } = params;

  // 确认角色存在
  const role = await prisma.role.findUnique({
    where: {
      id: roleId,
    },
    select: {
      id: true,
      name: true,
    },
  });

  if (!role) {
    return null;
  }

  // 构造查询条件
  const where: Prisma.UserRoleWhereInput = {
    roleId,
  };

  // 按用户姓名、邮箱或手机号搜索
  if (q) {
    where.user = {
      is: {
        OR: [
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
        ],
      },
    };
  }

  // 查询当前页成员和总记录数
  const [rows, total] = await prisma.$transaction([
    prisma.userRole.findMany({
      where,

      orderBy: [
        {
          createdAt: "desc",
        },
        {
          userId: "asc",
        },
      ],

      skip: (page - 1) * pageSize,

      take: pageSize,

      select: {
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            status: true,
          },
        },
      },
    }),

    prisma.userRole.count({
      where,
    }),
  ]);

  return {
    role,
    rows: rows.map((item) => ({
      id: item.user.id,
      name: item.user.name,
      email: item.user.email,
      phone: item.user.phone,
      // 数据库中 status 允许为空，空值等效于不可登录，统一按禁用处理
      status: item.user.status === "active" ? "active" : "disabled",
      assignedAt: item.createdAt,
    })) satisfies RoleMemberListRow[],
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  };
}

// 查询可添加到当前角色的用户
export async function listSelectableUsers(
  roleId: string,
  params: RoleMemberListParams,
) {
  // 必须拥有分配用户权限
  await requirePermission("role:assign_users");

  const { page, pageSize, q } = params;

  // 候选用户必须同时满足：账号启用、尚未加入当前角色
  const where: Prisma.UserWhereInput = {
    status: "active",
    roles: {
      none: {
        roleId,
      },
    },
  };

  // 按用户姓名、邮箱或手机号搜索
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

  // 查询当前页候选用户和总记录数
  const [rows, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,

      orderBy: [
        {
          createdAt: "desc",
        },
        {
          id: "asc",
        },
      ],

      skip: (page - 1) * pageSize,

      take: pageSize,

      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
      },
    }),

    prisma.user.count({
      where,
    }),
  ]);

  return {
    rows: rows.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      // 数据库中 status 允许为空，空值等效于不可登录，统一按禁用处理
      status: user.status === "active" ? "active" : "disabled",
      createdAt: user.createdAt,
    })) satisfies RoleSelectableUserRow[],
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  };
}

// 批量添加角色成员
export async function addRoleMembers(
  roleId: string,
  userIds: string[],
  actor: AuditActor,
) {
  // 必须拥有分配用户权限
  await assertPermission("role:assign_users");

  const access = await getAccess();

  return prisma.$transaction(async (tx) => {
    // 读取角色，确认存在并拿到角色权限
    const role = await tx.role.findUniqueOrThrow({
      where: {
        id: roleId,
      },
      select: {
        id: true,
        name: true,
        code: true,
        permissions: {
          select: {
            permission: true,
          },
        },
      },
    });

    // 超管角色只能由超管管理员维护成员
    if (role.code === SUPER_ADMIN && !access.isSuperAdmin) {
      throw new ProtectedSuperAdminMembersError();
    }

    // 普通用户不能管理权限超出自身范围的角色
    if (
      !access.isSuperAdmin &&
      !hasPermissionScope(
        access.permissions,
        role.permissions.map((item) => item.permission),
      )
    ) {
      throw new ProtectedRoleScopeError();
    }

    // 去重，避免同一个用户被重复提交
    const uniqueUserIds = [...new Set(userIds)];

    if (uniqueUserIds.length === 0) {
      return 0;
    }

    // 重新确认本次提交的用户全部处于启用状态
    const activeUserCount = await tx.user.count({
      where: {
        id: {
          in: uniqueUserIds,
        },
        status: "active",
      },
    });

    if (activeUserCount !== uniqueUserIds.length) {
      throw new DisabledUserCannotBeMemberError();
    }

    // 过滤已经是成员的用户，避免重复写入关联
    const existing = await tx.userRole.findMany({
      where: {
        roleId,
        userId: {
          in: uniqueUserIds,
        },
      },
      select: {
        userId: true,
      },
    });

    const existingIds = new Set(existing.map((item) => item.userId));

    const data = uniqueUserIds
      .filter((userId) => !existingIds.has(userId))
      .map((userId) => ({
        roleId,
        userId,
      }));

    if (data.length === 0) {
      return 0;
    }

    // 批量写入关联记录
    const result = await tx.userRole.createMany({
      data,
      skipDuplicates: true,
    });

    // 写入添加成员审计日志
    if (result.count > 0) {
      await writeAuditLog(tx, actor, {
        action: "role.member.add",
        targetType: "role",
        targetId: role.id,
        targetLabel: `${role.name} (${role.code})`,
        details: {
          operation: "add_role_members",
          addedCount: result.count,
          userIds: data.map((item) => item.userId),
        },
      });
    }

    return result.count;
  });
}

// 移除单个角色成员
export async function removeRoleMember(
  roleId: string,
  userId: string,
  actor: AuditActor,
) {
  // 必须拥有分配用户权限
  await assertPermission("role:assign_users");

  const access = await getAccess();

  return prisma.$transaction(
    async (tx) => {
      // 读取角色，确认存在并拿到角色权限
      const role = await tx.role.findUniqueOrThrow({
        where: {
          id: roleId,
        },
        select: {
          id: true,
          name: true,
          code: true,
          permissions: {
            select: {
              permission: true,
            },
          },
        },
      });

      // 超管角色只能由超管管理员维护成员
      if (role.code === SUPER_ADMIN && !access.isSuperAdmin) {
        throw new ProtectedSuperAdminMembersError();
      }

      // 普通用户不能管理权限超出自身范围的角色
      if (
        !access.isSuperAdmin &&
        !hasPermissionScope(
          access.permissions,
          role.permissions.map((item) => item.permission),
        )
      ) {
        throw new ProtectedRoleScopeError();
      }

      // 超管角色不能移除最后一名启用的成员
      if (role.code === SUPER_ADMIN) {
        await assertNotLastActiveSuperAdmin(tx, userId);
      }

      // 删除关联记录，返回是否真的删除了数据
      const result = await tx.userRole.deleteMany({
        where: {
          userId,
          roleId,
        },
      });

      // 写入移除成员审计日志
      if (result.count > 0) {
        await writeAuditLog(tx, actor, {
          action: "role.member.remove",
          targetType: "role",
          targetId: role.id,
          targetLabel: `${role.name} (${role.code})`,
          details: {
            operation: "remove_role_member",
            userId,
          },
        });
      }

      return result.count > 0;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 查询角色当前权限
export async function getRolePermissionAssignment(
  roleId: string,
): Promise<RolePermissionAssignment | null> {
  // 必须拥有分配权限权限
  await requirePermission("role:assign_permission");

  const role = await prisma.role.findUnique({
    where: {
      id: roleId,
    },
    select: {
      id: true,
      name: true,
      code: true,
      isSystem: true,
      permissions: {
        select: {
          permission: true,
        },
      },
      dataScopes: {
        select: {
          resource: true,
          scope: true,
        },
      },
    },
  });

  if (!role) {
    return null;
  }

  // 超管角色默认拥有全部权限，不需要维护数据库关联记录
  // 注意：不能用 isSystem 判断，它只表示「内置角色不允许改删」
  const isSuperAdmin = role.code === "super_admin";

  const permissions: PermissionCode[] = isSuperAdmin
    ? [...PERMISSION_CODES]
    : role.permissions.map((item) => item.permission).filter(isPermissionCode);

  // 超级管理员固定拥有全部数据范围
  // 其他角色未配置时默认 SELF
  const dataScopes = DATA_SCOPE_RESOURCES.map((item) => {
    if (isSuperAdmin) {
      return {
        resource: item.resource,
        scope: "ALL" as const,
      };
    }

    const saved = role.dataScopes.find(
      (scope) => scope.resource === item.resource,
    );

    return {
      resource: item.resource,
      scope: saved?.scope ?? "SELF",
    };
  });
  return {
    id: role.id,
    name: role.name,
    code: role.code,
    isSystem: role.isSystem,
    permissions,
    dataScopes,
  };
}

// 检查操作者是否有权授予指定数据范围
async function assertCanGrantDataScope(
  tx: Prisma.TransactionClient,
  resource: string,
  permission: string,
  requestedScope: "SELF" | "ALL",
  isSuperAdmin: boolean,
  userId: string,
) {
  // SELF 不会扩大数据范围
  // 超级管理员不受限制
  if (requestedScope !== "ALL" || isSuperAdmin) {
    return;
  }

  // 操作者必须在拥有当前业务权限的角色中，
  // 已经拥有 ALL 数据范围
  const matched = await tx.roleDataScope.findFirst({
    where: {
      resource,
      scope: "ALL",
      role: {
        users: {
          some: {
            userId,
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

  if (!matched) {
    throw new CannotGrantDataScopeError();
  }
}
// 保存角色权限
export async function saveRolePermissions(
  roleId: string,
  values: SaveRolePermissionsValues,
  actor: AuditActor,
) {
  // Service 层再次保护
  await assertPermission("role:assign_permission");

  const access = await getAccess();

  // 再次验证权限清单，避免其他调用方绕过 Action
  const invalidCodes = [...values.add, ...values.remove].filter(
    (code) => !isPermissionCode(code),
  );

  if (invalidCodes.length > 0) {
    throw new Error("存在无效的权限编码");
  }

  return prisma.$transaction(async (tx) => {
    // 查询角色和当前权限
    const role = await tx.role.findUnique({
      where: {
        id: roleId,
      },
      select: {
        id: true,
        name: true,
        code: true,
        isSystem: true,
        permissions: {
          select: {
            permission: true,
          },
        },
        dataScopes: {
          select: {
            resource: true,
            scope: true,
          },
        },
      },
    });

    if (!role) {
      throw new RoleNotFoundError();
    }

    // 系统角色不允许修改权限
    if (role.isSystem) {
      throw new ProtectedSystemRolePermissionError();
    }

    // 普通用户不能修改权限超出自身范围的角色
    if (
      !access.isSuperAdmin &&
      !hasPermissionScope(
        access.permissions,
        role.permissions.map((item) => item.permission),
      )
    ) {
      throw new ProtectedRoleScopeError();
    }

    // 普通用户不能授予自己没有的权限
    if (
      !access.isSuperAdmin &&
      !values.add.every((code) => access.permissions.includes(code))
    ) {
      throw new CannotGrantPermissionError();
    }

    // 当前数据库中实际有效的权限集合
    const currentPermissions = new Set(
      role.permissions.map((item) => item.permission).filter(isPermissionCode),
    );

    // 计算真正需要新增的权限
    const addedPermissions = values.add.filter(
      (code) => !currentPermissions.has(code),
    );

    // 计算真正需要移除的权限
    const removedPermissions = values.remove.filter((code) =>
      currentPermissions.has(code),
    );

    // 当前角色的数据范围
    const currentScopeMap = new Map(
      role.dataScopes.map((item) => [item.resource, item.scope]),
    );

    // 本次发生变化的数据范围
    const changedDataScopes: {
      resource: string;
      before: "SELF" | "ALL";
      after: "SELF" | "ALL";
    }[] = [];

    for (const item of values.dataScopes) {
      const currentScope = currentScopeMap.get(item.resource) ?? "SELF";

      // 没有变化，不需要保存
      if (currentScope === item.scope) {
        continue;
      }

      const resourceConfig = DATA_SCOPE_RESOURCES.find(
        (resource) => resource.resource === item.resource,
      );

      if (!resourceConfig) {
        throw new Error("无效的数据资源");
      }

      // 检查是否有权授予 ALL
      await assertCanGrantDataScope(
        tx,
        item.resource,
        resourceConfig.permission,
        item.scope,
        access.isSuperAdmin,
        access.user.id,
      );

      changedDataScopes.push({
        resource: item.resource,
        before: currentScope,
        after: item.scope,
      });

      // 保存数据范围
      await tx.roleDataScope.upsert({
        where: {
          roleId_resource: {
            roleId,
            resource: item.resource,
          },
        },
        create: {
          roleId,
          resource: item.resource,
          scope: item.scope,
        },
        update: {
          scope: item.scope,
        },
      });
    }

    // 没有实际变化，不写数据库，也不记录审计
    if (
      addedPermissions.length === 0 &&
      removedPermissions.length === 0 &&
      changedDataScopes.length === 0
    ) {
      return {
        added: 0,
        removed: 0,
        scopeChanged: 0,
      };
    }

    // 新增权限关联
    if (addedPermissions.length > 0) {
      await tx.rolePermission.createMany({
        data: addedPermissions.map((permission) => ({
          roleId,
          permission,
        })),
        skipDuplicates: true,
      });
    }

    // 删除权限关联
    if (removedPermissions.length > 0) {
      await tx.rolePermission.deleteMany({
        where: {
          roleId,
          permission: {
            in: removedPermissions,
          },
        },
      });
    }

    // 写入权限变更审计
    await writeAuditLog(tx, actor, {
      action: "role.permission.update",
      targetType: "role",
      targetId: role.id,
      targetLabel: `${role.name} (${role.code})`,
      details: {
        operation: "update_role_permissions",
        added: addedPermissions,
        removed: removedPermissions,
      },
    });

    // 数据范围变化单独记录审计
    if (changedDataScopes.length > 0) {
      await writeAuditLog(tx, actor, {
        action: "role.data_scope.update",
        targetType: "role",
        targetId: role.id,
        targetLabel: `${role.name} (${role.code})`,
        details: {
          operation: "update_role_data_scopes",
          changes: changedDataScopes,
        },
      });
    }

    return {
      added: addedPermissions.length,
      removed: removedPermissions.length,
      scopeChanged: changedDataScopes.length,
    };
  });
}
