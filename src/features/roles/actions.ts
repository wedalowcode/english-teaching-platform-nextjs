"use server";

import {
  requireUser,
  isAdmin,
} from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { getFieldErrors } from "@/lib/form-errors";
import { prismaCode } from "@/lib/prisma-error";

import {
  createRole,
  RoleCodeAlreadyExistsError,
} from "./service";

import { createRoleSchema } from "./schema";

import type { ActionResult } from "@/components/form/types";

// 管理员创建角色
export async function createRoleAction(
  input: unknown
): Promise<ActionResult> {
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