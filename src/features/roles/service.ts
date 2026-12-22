import "server-only";

import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/features/auth/session";

import type {
  CreateRoleValues,
  RoleListParams,
  RoleMemberListParams,
  UpdateRoleValues,
} from "./schema";
import type { RoleListRow, RoleMemberListRow } from "./types";
import type { AuditActor } from "@/features/audit/types";
import { writeAuditLog } from "@/features/audit/service";
import { prismaCode } from "@/lib/prisma-error";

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
// 角色编码已经存在
export class RoleCodeAlreadyExistsError extends Error {
  constructor() {
    super("角色编码已经存在");
    this.name = "RoleCodeAlreadyExistsError";
  }
}

// 系统角色不允许修改
export class ProtectedSystemRoleError extends Error {
  constructor() {
    super("系统角色不允许修改");
    this.name = "ProtectedSystemRoleError";
  }
}

// 系统角色不允许删除
export class ProtectedSystemRoleDeleteError extends Error {
  constructor() {
    super("系统角色不允许删除");
    this.name = "ProtectedSystemRoleDeleteError";
  }
}

// 角色存在关联成员，不允许删除
export class RoleHasMembersError extends Error {
  constructor() {
    super("该角色存在关联数据，无法删除");
    this.name = "RoleHasMembersError";
  }
}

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
