"use server";

import { requireUser, isAdmin } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { getFieldErrors } from "@/lib/form-errors";
import { prismaCode } from "@/lib/prisma-error";

import {
  createRole,
  updateRole,
  deleteRole,
  RoleCodeAlreadyExistsError,
  ProtectedSystemRoleError,
  ProtectedSystemRoleDeleteError,
  RoleHasMembersError,
} from "./service";

import { createRoleSchema, updateRoleSchema } from "./schema";

import type { ActionResult } from "@/components/form/types";

// 管理员创建角色
export async function createRoleAction(input: unknown): Promise<ActionResult> {
  // 先验证当前用户是否登录
  const currentUser = await requireUser();

  // 只有管理员可以创建角色
  if (!isAdmin(currentUser)) {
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

    const code = prismaCode(error);

    console.error("createRoleAction failed", {
      code,
    });

    return {
      success: false,
      message: "创建角色失败，请稍后重试",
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

  // 只有管理员可以修改角色
  if (!isAdmin(currentUser)) {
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

    const code = prismaCode(error);

    console.error("updateRoleAction failed", {
      code,
    });

    return {
      success: false,
      message: "更新角色失败，请稍后重试",
    };
  }
}

// 管理员删除角色
export async function deleteRoleAction(roleId: string): Promise<ActionResult> {
  // 验证当前用户是否登录
  const currentUser = await requireUser();

  // 只有管理员可以删除角色
  if (!isAdmin(currentUser)) {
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

    console.error("deleteRoleAction failed", {
      roleId,
      code,
    });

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

    return {
      success: false,
      message: "删除角色失败，请稍后重试",
    };
  }
}
