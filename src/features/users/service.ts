import "server-only";

import { hashPassword } from "better-auth/crypto";

import { prisma } from "@/lib/prisma";
import {
  assertPermission,
  getAccess,
  hasPermissionScope,
  requirePermission,
  SUPER_ADMIN,
} from "@/features/permissions/access";
import { assertNotLastActiveSuperAdmin } from "@/features/roles/service";

import { Prisma } from "@/generated/prisma/client";
import { writeAuditLog } from "@/features/audit/service";

import type { AuditActor } from "@/features/audit/types";
import type {
  CreateUserValues,
  UserListParams,
  UpdateUserValues,
} from "./schema";
import type { UserListRow } from "./types";

// 排序字段映射
function getOrderBy(
  sort: UserListParams["sort"],
  order: UserListParams["order"],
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
  // 必须拥有查看用户权限
  await requirePermission("user:read");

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
      orderBy: [getOrderBy(sort, order), { id: "asc" }],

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
    // 数据库中 status 允许为空，空值等效于不可登录，统一按禁用处理
    status: user.status === "active" ? "active" : "disabled",
  }));

  return {
    rows,
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  };
}

// 邮箱已被占用
export class EmailAlreadyUsedError extends Error {
  constructor() {
    super("邮箱已经被使用");
    this.name = "EmailAlreadyUsedError";
  }
}
// 不能管理权限超出自身范围的用户
export class ProtectedUserScopeError extends Error {
  constructor() {
    super("不能管理权限超出自身范围的用户");
    this.name = "ProtectedUserScopeError";
  }
}

// 判断当前操作人是否可以管理目标用户
async function assertCanManageUser(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const access = await getAccess();

  if (access.isSuperAdmin) {
    return;
  }

  const target = await tx.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      roles: {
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
      },
    },
  });

  if (!target) {
    return;
  }

  // 目标账号拥有超级管理员角色，普通管理员不能管理
  if (target.roles.some((item) => item.role.code === SUPER_ADMIN)) {
    throw new ProtectedUserScopeError();
  }

  const targetPermissions = target.roles.flatMap((item) =>
    item.role.permissions.map((permission) => permission.permission),
  );

  // 目标账号权限超出当前操作人范围
  if (!hasPermissionScope(access.permissions, targetPermissions)) {
    throw new ProtectedUserScopeError();
  }
}
// 判断是否是 Prisma 唯一约束冲突（P2002）
function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}
// 用户没有 credential 账号，例如只通过第三方登录创建
export class CredentialAccountNotFoundError extends Error {
  constructor() {
    super("该用户没有密码账号");
    this.name = "CredentialAccountNotFoundError";
  }
}
// 创建用户
export async function createUser(values: CreateUserValues, actor: AuditActor) {
  // 必须拥有创建用户权限
  await assertPermission("user:create");

  const { name, phone, email, password } = values;

  // 检查邮箱是否已经存在
  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
    },
  });

  if (existingUser) {
    throw new EmailAlreadyUsedError();
  }

  // 使用 Better Auth 的密码哈希方法
  const hashedPassword = await hashPassword(password);

  try {
    // 用户和 credential account 必须同时创建成功
    await prisma.$transaction(async (tx) => {
      const userId = crypto.randomUUID();

      await tx.user.create({
        data: {
          id: userId,
          name,
          email,
          phone: phone || null,
          status: "active",
        },
      });

      await tx.account.create({
        data: {
          id: crypto.randomUUID(),
          accountId: userId,
          providerId: "credential",
          userId,
          password: hashedPassword,
        },
      });

      // 创建成功同样要留审计，且与业务写入在同一事务内
      await writeAuditLog(tx, actor, {
        action: "user.create",
        targetType: "user",
        targetId: userId,
        targetLabel: `${name} (${email})`,
        details: {
          operation: "create_user",
        },
      });
    });
  } catch (error) {
    // 并发情况下，前面的查重可能通过，
    // 但写入时仍会触发数据库唯一约束
    if (isUniqueConstraintError(error)) {
      throw new EmailAlreadyUsedError();
    }

    throw error;
  }
}

// 修改用户资料
export async function updateUser(
  userId: string,
  values: UpdateUserValues,
  actor: AuditActor,
) {
  // 必须拥有修改用户权限
  await assertPermission("user:update");

  await prisma.$transaction(
    async (tx) => {
      // 先读取修改前的数据，用于比对真正变化的字段
      const before = await tx.user.findUniqueOrThrow({
        where: {
          id: userId,
        },
        select: {
          name: true,
          phone: true,
          status: true,
          email: true,
        },
      });

      // 不能管理权限超出自身范围的用户
      await assertCanManageUser(tx, userId);

      const after = {
        name: values.name,
        phone: values.phone || null,
        status: values.status,
      };

      // 禁用账号时，不能禁用最后一名启用的超级管理员
      if (after.status !== "active" && before.status === "active") {
        await assertNotLastActiveSuperAdmin(tx, userId);
      }

      // 只把真正变化的字段写进审计
      const changed = (["name", "phone", "status"] as const).filter(
        (key) => before[key] !== after[key],
      );

      // 没有任何变化时直接返回，既不写库也不写审计
      if (changed.length === 0) {
        return;
      }

      await tx.user.update({
        where: {
          id: userId,
        },

        data: after,
      });

      // 统一走审计服务，由它补齐操作人快照、IP 和 User-Agent
      await writeAuditLog(tx, actor, {
        action: "user.update",
        targetType: "user",
        targetId: userId,
        targetLabel: `${after.name} (${before.email})`,
        details: {
          changed,
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 管理员重置用户密码
export async function resetUserPassword(
  userId: string,
  password: string,
  actor: AuditActor,
) {
  // 必须拥有重置密码权限
  await assertPermission("user:reset_password");

  // 明文只在内存里停留，落库前换成 Better Auth 的哈希
  const hashedPassword = await hashPassword(password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        name: true,
        email: true,
      },
    });

    // 不能管理权限超出自身范围的用户
    await assertCanManageUser(tx, userId);

    // updateMany 没匹配到记录时不会报错，必须自己检查影响行数
    const account = await tx.account.updateMany({
      where: {
        userId,
        providerId: "credential",
      },
      data: {
        password: hashedPassword,
      },
    });

    if (account.count === 0) {
      throw new CredentialAccountNotFoundError();
    }

    // 密码已经变化，旧会话必须全部失效
    await tx.session.deleteMany({
      where: { userId },
    });

    await writeAuditLog(tx, actor, {
      action: "user.reset_password",
      targetType: "user",
      targetId: userId,
      targetLabel: `${user.name} (${user.email})`,
      details: {
        operation: "password_reset",
        sessionsRevoked: true,
      },
    });
  });
}

// 管理员删除用户
export async function deleteUser(userId: string, actor: AuditActor) {
  // 必须拥有删除用户权限
  await assertPermission("user:delete");

  await prisma.$transaction(
    async (tx) => {
      // 删除之后就查不到这条数据了，必须先取快照
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          name: true,
          email: true,
        },
      });

      // 不能管理权限超出自身范围的用户
      await assertCanManageUser(tx, userId);

      // 不能删除最后一名启用的超级管理员
      await assertNotLastActiveSuperAdmin(tx, userId);

      const customerCount = await prisma.customer.count({
        where: {
          ownerId: userId,
        },
      });

      if (customerCount > 0) {
        throw new Error("该用户仍负责客户，请先转交名下客户");
      }

      await tx.user.delete({
        where: { id: userId },
      });

      await writeAuditLog(tx, actor, {
        action: "user.delete",
        targetType: "user",
        targetId: userId,
        targetLabel: `${user.name} (${user.email})`,
        details: {
          operation: "physical_delete",
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 管理员启用或禁用用户
export async function changeUserStatus(
  userId: string,
  status: "active" | "disabled",
  actor: AuditActor,
) {
  // 必须拥有修改账号状态权限
  await assertPermission("user:change_status");

  await prisma.$transaction(
    async (tx) => {
      // 查询目标用户当前状态
      const user = await tx.user.findUniqueOrThrow({
        where: {
          id: userId,
        },
        select: {
          name: true,
          email: true,
          status: true,
        },
      });

      // 不能管理权限超出自身范围的用户
      await assertCanManageUser(tx, userId);

      // 禁用账号时，不能禁用最后一名启用的超级管理员
      if (status !== "active") {
        await assertNotLastActiveSuperAdmin(tx, userId);
      }

      // 数据库中的空状态也按照禁用处理
      const currentStatus = user.status === "active" ? "active" : "disabled";

      // 如果状态没有发生变化，不需要重复更新和记录审计
      if (currentStatus === status) {
        return;
      }

      // 更新用户状态
      await tx.user.update({
        where: {
          id: userId,
        },
        data: {
          status,
        },
      });

      // 禁用账号时，删除该用户所有已有会话
      if (status === "disabled") {
        await tx.session.deleteMany({
          where: {
            userId,
          },
        });
      }

      // 写入审计日志
      await writeAuditLog(tx, actor, {
        action: status === "active" ? "user.enable" : "user.disable",
        targetType: "user",
        targetId: userId,
        targetLabel: `${user.name} (${user.email})`,
        details: {
          from: currentStatus,
          to: status,
          sessionsRevoked: status === "disabled",
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}
