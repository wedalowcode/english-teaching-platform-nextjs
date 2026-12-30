"use server";

import { requireUser } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { can, PermissionDeniedError } from "@/features/permissions/access";

import { getFieldErrors } from "@/lib/form-errors";
import { logError } from "@/lib/log-error";
import { prismaCode } from "@/lib/prisma-error";

import {
  createRole,
  updateRole,
  deleteRole,
  addRoleMembers,
  removeRoleMember,
  listSelectableUsers,
  saveRolePermissions,
} from "./service";

import {
  RoleCodeAlreadyExistsError,
  ProtectedSystemRoleError,
  ProtectedSystemRoleDeleteError,
  RoleHasMembersError,
  ProtectedSystemRolePermissionError,
  RoleNotFoundError,
  ProtectedSuperAdminMembersError,
  ProtectedRoleScopeError,
  CannotGrantPermissionError,
  LastSuperAdminMemberError,
  DisabledUserCannotBeMemberError,
  CannotGrantDataScopeError,
} from "./errors";

import {
  addRoleMembersSchema,
  createRoleSchema,
  roleMemberListParamsSchema,
  updateRoleSchema,
  saveRolePermissionsSchema,
} from "./schema";

import type { RoleSelectableUsersResult } from "./types";

import type { ActionResult } from "@/components/form/types";

// 管理员创建角色
export async function createRoleAction(input: unknown): Promise<ActionResult> {
  // 先验证当前用户是否登录
  const currentUser = await requireUser();

  // 必须有创建角色权限
  if (!(await can("role:create"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 服务端再次校验客户端提交的数据
  const parsed = createRoleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    // 获取审计操作人信息
    const actor = await getAuditActor(currentUser);

    // 调用 Service 创建角色
    await createRole(parsed.data, actor);

    return {
      success: true,
      message: "角色创建成功",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 角色编码重复
    if (error instanceof RoleCodeAlreadyExistsError) {
      return {
        success: false,
        message: "角色编码已经存在",
        fieldErrors: {
          code: "该角色编码已经被使用",
        },
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError("createRoleAction", error);

    return {
      success: false,
      message: `创建角色失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员更新角色
export async function updateRoleAction(
  roleId: string,
  input: unknown,
): Promise<ActionResult> {
  // 先验证当前用户是否登录
  const currentUser = await requireUser();

  // 必须有修改角色权限
  if (!(await can("role:update"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 服务端再次校验客户端提交的数据
  const parsed = updateRoleSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    // 获取审计操作人信息
    const actor = await getAuditActor(currentUser);

    // 调用 Service 更新角色
    await updateRole(roleId, parsed.data, actor);

    return {
      success: true,
      message: "角色更新成功",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 系统角色不允许修改
    if (error instanceof ProtectedSystemRoleError) {
      return {
        success: false,
        message: "系统角色不允许修改",
      };
    }

    // 角色不存在
    if (prismaCode(error) === "P2025") {
      return {
        success: false,
        message: "角色不存在或已经被删除",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "updateRoleAction",
      error,
      { roleId },
    );

    return {
      success: false,
      message: `更新角色失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员删除角色
export async function deleteRoleAction(roleId: string): Promise<ActionResult> {
  // 验证当前用户是否登录
  const currentUser = await requireUser();

  // 必须有删除角色权限
  if (!(await can("role:delete"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  try {
    // 获取审计操作人信息
    const actor = await getAuditActor(currentUser);

    // 调用 Service 删除角色
    await deleteRole(roleId, actor);

    return {
      success: true,
      message: "角色已删除",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 系统角色不允许删除
    if (error instanceof ProtectedSystemRoleDeleteError) {
      return {
        success: false,
        message: "系统角色不允许删除",
      };
    }

    // 角色存在关联成员
    if (error instanceof RoleHasMembersError) {
      return {
        success: false,
        message: "该角色存在关联数据，无法删除",
      };
    }

    const code = prismaCode(error);

    // 目标角色已经不存在
    if (code === "P2025") {
      return {
        success: false,
        message: "角色不存在或已被删除，请刷新列表",
      };
    }

    // 外键限制拒绝删除
    // 只有实际存在 Restrict 等外键约束时，才可能出现这个错误
    if (code === "P2003") {
      return {
        success: false,
        message: "该角色存在关联数据，无法删除",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "deleteRoleAction",
      error,
      { roleId },
    );

    return {
      success: false,
      message: `删除角色失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员批量添加角色成员
export async function addRoleMembersAction(
  roleId: string,
  input: unknown,
): Promise<ActionResult<number>> {
  // 验证当前用户是否登录
  const currentUser = await requireUser();

  // 必须有分配用户权限
  if (!(await can("role:assign_users"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 服务端再次校验客户端提交的数据
  const parsed = addRoleMembersSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    // 获取审计操作人信息
    const actor = await getAuditActor(currentUser);

    // 调用 Service 添加成员
    const added = await addRoleMembers(
      roleId,
      parsed.data.userIds,
      actor,
    );

    return {
      success: true,
      data: added,
      message: `已添加 ${added} 名成员`,
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 超管角色只能由超管管理员维护
    if (error instanceof ProtectedSuperAdminMembersError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 不能管理权限超出自身范围的角色
    if (error instanceof ProtectedRoleScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 提交的用户中存在禁用账号
    if (error instanceof DisabledUserCannotBeMemberError) {
      return {
        success: false,
        message: "已禁用的用户不能加入角色",
      };
    }

    const code = prismaCode(error);

    // 角色不存在
    if (code === "P2025") {
      return {
        success: false,
        message: "角色不存在或已被删除，请刷新页面",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "addRoleMembersAction",
      error,
      { roleId },
    );

    return {
      success: false,
      message: `添加成员失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员移除角色成员
export async function removeRoleMemberAction(
  roleId: string,
  userId: string,
): Promise<ActionResult<boolean>> {
  // 验证当前用户是否登录
  const currentUser = await requireUser();

  // 必须有分配用户权限
  if (!(await can("role:assign_users"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  try {
    // 获取审计操作人信息
    const actor = await getAuditActor(currentUser);

    // 调用 Service 移除成员
    const removed = await removeRoleMember(roleId, userId, actor);

    return {
      success: true,
      data: removed,
      message: removed ? "成员已移除" : "该用户已不在当前角色中",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 超管角色只能由超管管理员维护
    if (error instanceof ProtectedSuperAdminMembersError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 不能管理权限超出自身范围的角色
    if (error instanceof ProtectedRoleScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 超管角色至少保留一名启用成员
    if (error instanceof LastSuperAdminMemberError) {
      return {
        success: false,
        message: error.message,
      };
    }

    const code = prismaCode(error);

    // 并发事务冲突
    if (code === "P2034") {
      return {
        success: false,
        message: "操作冲突，请稍后重试",
      };
    }

    // 角色不存在
    if (code === "P2025") {
      return {
        success: false,
        message: "角色不存在或已被删除，请刷新页面",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "removeRoleMemberAction",
      error,
      { roleId, userId },
    );

    return {
      success: false,
      message: `移除成员失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 查询可添加的候选用户
export async function listSelectableUsersAction(
  roleId: string,
  input: unknown,
): Promise<ActionResult<RoleSelectableUsersResult>> {
  // 验证当前用户是否登录
  await requireUser();

  // 必须有分配用户权限
  if (!(await can("role:assign_users"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 复用成员列表的分页参数 Schema
  const parsed = roleMemberListParamsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "查询参数不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const result = await listSelectableUsers(roleId, parsed.data);

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "listSelectableUsersAction",
      error,
      { roleId },
    );

    return {
      success: false,
      message: `查询候选用户失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员保存角色权限
export async function saveRolePermissionsAction(
  roleId: string,
  input: unknown,
): Promise<ActionResult> {
  // 验证当前用户是否登录
  const currentUser = await requireUser();

  // 必须有分配权限权限
  if (!(await can("role:assign_permission"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 服务端校验提交的数据
  const parsed = saveRolePermissionsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    // 获取审计操作人
    const actor = await getAuditActor(currentUser);

    // 调用 Service 保存权限
    const result = await saveRolePermissions(roleId, parsed.data, actor);

    return {
      success: true,
      message:
        `权限保存成功，新增 ${result.added} 项，` +
        `移除 ${result.removed} 项，` +
        `调整数据范围 ${result.scopeChanged} 项`,
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 系统角色不允许修改权限
    if (error instanceof ProtectedSystemRolePermissionError) {
      return {
        success: false,
        message: "系统角色不允许修改权限",
      };
    }

    // 不能管理权限超出自身范围的角色
    if (error instanceof ProtectedRoleScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 不能分配自己没有的权限
    if (error instanceof CannotGrantPermissionError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 不能授予超出自身范围的数据权限
    if (error instanceof CannotGrantDataScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 角色不存在
    if (error instanceof RoleNotFoundError) {
      return {
        success: false,
        message: "角色不存在或已经被删除",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "saveRolePermissionsAction",
      error,
      { roleId },
    );

    return {
      success: false,
      message: `保存权限失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}
