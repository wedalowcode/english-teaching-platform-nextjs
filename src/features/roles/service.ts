import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/features/auth/session";

import type {
  CreateRoleValues,
  RoleListParams,
  RoleMemberListParams,
  SaveRolePermissionsValues,
  UpdateRoleValues,
} from "./schema";
import type { RoleListRow, RoleMemberListRow, RoleSelectableUserRow, RolePermissionAssignment } from "./types";
import type { AuditActor } from "@/features/audit/types";
import { writeAuditLog } from "@/features/audit/service";
import { prismaCode } from "@/lib/prisma-error";
import { isAdmin } from "@/features/auth/session";
import {
  isPermissionCode,
  PERMISSION_CODES,
} from "@/features/permissions/constants";

import type { PermissionCode } from "@/features/permissions/constants";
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

// 判断当前操作人是否有权维护超管角色成员
function assertCanManageSuperAdminMembers(
  roleCode: string,
  actor: AuditActor,
) {
  if (roleCode === "super_admin" && !isAdmin(actor)) {
    throw new ProtectedSuperAdminMembersError();
  }
}
import {
  DisabledUserCannotBeMemberError,
  LastSuperAdminMemberError,
  ProtectedSuperAdminMembersError,
  ProtectedSystemRoleDeleteError,
  ProtectedSystemRoleError,
  ProtectedSystemRolePermissionError,
  RoleCodeAlreadyExistsError,
  RoleHasMembersError,
  RoleNotFoundError,
} from "./errors";
// 查询角色列表
export async function listRoles(params: RoleListParams) {
  // 只有管理员可以查询角色列表
  await requireAdmin();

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
  // 只有管理员可以查询角色成员
  await requireAdmin();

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
  // 只有管理员可以查询候选用户
  await requireAdmin();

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
  return prisma.$transaction(async (tx) => {
    // 读取角色，确认存在并拿到角色编码
    const role = await tx.role.findUniqueOrThrow({
      where: {
        id: roleId,
      },
      select: {
        id: true,
        code: true,
      },
    });

    // 超管角色只能由超管管理员维护成员
    assertCanManageSuperAdminMembers(role.code, actor);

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

    return result.count;
  });
}

// 移除单个角色成员
export async function removeRoleMember(
  roleId: string,
  userId: string,
  actor: AuditActor,
) {
  return prisma.$transaction(async (tx) => {
    // 读取角色，确认存在并拿到角色编码
    const role = await tx.role.findUniqueOrThrow({
      where: {
        id: roleId,
      },
      select: {
        id: true,
        code: true,
      },
    });

    // 超管角色只能由超管管理员维护成员
    assertCanManageSuperAdminMembers(role.code, actor);

    // 超管角色必须至少保留一名启用状态的成员
    if (role.code === "super_admin") {
      const member = await tx.userRole.findUnique({
        where: {
          userId_roleId: {
            userId,
            roleId,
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

      // 关联不存在，按未移除处理
      if (!member) {
        return false;
      }

      // 只有移除启用状态的成员，才会减少启用成员数量
      if (member.user.status === "active") {
        const activeMemberCount = await tx.userRole.count({
          where: {
            roleId,
            user: {
              is: {
                status: "active",
              },
            },
          },
        });

        if (activeMemberCount <= 1) {
          throw new LastSuperAdminMemberError();
        }
      }
    }

    // 删除关联记录，返回是否真的删除了数据
    const result = await tx.userRole.deleteMany({
      where: {
        userId,
        roleId,
      },
    });

    return result.count > 0;
  });
}

// 查询角色当前权限
export async function getRolePermissionAssignment(
  roleId: string,
): Promise<RolePermissionAssignment | null> {
  // 只有管理员可以查看角色权限
  await requireAdmin();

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
    : role.permissions
        .map((item) => item.permission)
        .filter(isPermissionCode);

  return {
    id: role.id,
    name: role.name,
    code: role.code,
    isSystem: role.isSystem,
    permissions,
  };
}

// 保存角色权限
export async function saveRolePermissions(
  roleId: string,
  values: SaveRolePermissionsValues,
  actor: AuditActor,
) {
  // Service 层再次保护
  await requireAdmin();

  // 再次验证权限清单，避免其他调用方绕过 Action
  const invalidCodes = [
    ...values.add,
    ...values.remove,
  ].filter((code) => !isPermissionCode(code));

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
      },
    });

    if (!role) {
      throw new RoleNotFoundError();
    }

    // 系统角色不允许修改权限
    if (role.isSystem) {
      throw new ProtectedSystemRolePermissionError();
    }

    // 当前数据库中实际有效的权限集合
    const currentPermissions = new Set(
      role.permissions
        .map((item) => item.permission)
        .filter(isPermissionCode),
    );

    // 计算真正需要新增的权限
    const addedPermissions = values.add.filter(
      (code) => !currentPermissions.has(code),
    );

    // 计算真正需要移除的权限
    const removedPermissions = values.remove.filter(
      (code) => currentPermissions.has(code),
    );

    // 没有实际变化，不写数据库，也不记录审计
    if (
      addedPermissions.length === 0 &&
      removedPermissions.length === 0
    ) {
      return {
        added: 0,
        removed: 0,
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

    return {
      added: addedPermissions.length,
      removed: removedPermissions.length,
    };
  });
}