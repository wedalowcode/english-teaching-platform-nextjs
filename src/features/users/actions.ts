"use server";

import { requireUser } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import {
  can,
  PermissionDeniedError,
} from "@/features/permissions/access";

import { LastSuperAdminMemberError } from "@/features/roles/errors";

import { getFieldErrors } from "@/lib/form-errors";
import { logError } from "@/lib/log-error";
import { prismaCode } from "@/lib/prisma-error";

import {
  createUser,
  EmailAlreadyUsedError,
  updateUser,
  CredentialAccountNotFoundError,
  resetUserPassword,
  deleteUser,
  ProtectedUserScopeError,
  changeUserStatus,
} from "./service";

import {
  createUserSchema,
  updateUserSchema,
  resetUserPasswordSchema,
  changeUserStatusSchema,
} from "./schema";

import type { UpdateUserValues,ResetUserPasswordValues  } from "./schema";
import type { ActionResult } from "@/components/form/types";

// 管理员创建用户
export async function createUserAction(
  input: unknown
): Promise<ActionResult> {
  // 身份验证放在 try 外面
  // 避免 redirect 被普通 catch 捕获
  const currentUser = await requireUser();

  // 必须有创建用户权限
  if (!(await can("user:create"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 服务端再次校验
  const parsed = createUserSchema.safeParse(input);

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};

    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");

      fieldErrors[key] ??= issue.message;
    }

    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors,
    };
  }

  try {
    // 审计需要 IP 和 User-Agent，只能从请求头里取
    const actor = await getAuditActor(currentUser);

    await createUser(parsed.data, actor);

    return {
      success: true,
      message: "用户创建成功",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 邮箱冲突是预期内的业务结果
    if (error instanceof EmailAlreadyUsedError) {
      return {
        success: false,
        message: "邮箱已经被使用",
        fieldErrors: {
          email: "该邮箱已经被使用",
        },
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError("createUserAction", error);

    return {
      success: false,
      message: `创建用户失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员修改用户资料
export async function updateUserAction(
  userId: string,
  input: UpdateUserValues
): Promise<ActionResult> {
  // 身份验证放在 try 外面，避免 redirect 被普通 catch 捕获
  const currentUser = await requireUser();

  // 必须有修改用户权限
  if (!(await can("user:update"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 服务端再次校验，客户端传什么都不能直接信任
  const parsed = updateUserSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    // 审计需要 IP 和 User-Agent，只能从请求头里取
    const actor = await getAuditActor(currentUser);

    await updateUser(userId, parsed.data, actor);

    return {
      success: true,
      message: "用户资料已更新",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 不能管理权限超出自身范围的用户
    if (error instanceof ProtectedUserScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 不能禁用最后一名启用的超级管理员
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

    // P2025：记录不存在，通常是列表已经过期
    if (code === "P2025") {
      return {
        success: false,
        message: "用户不存在或已被删除，请刷新列表",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "updateUserAction",
      error,
      { userId },
    );

    return {
      success: false,
      message: `修改用户失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员重置用户密码
export async function resetUserPasswordAction(
  userId: string,
  input: ResetUserPasswordValues
): Promise<ActionResult> {
  const currentUser = await requireUser();

  // 必须有重置密码权限
  if (!(await can("user:reset_password"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  const parsed = resetUserPasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    // confirmPassword 只用于前端和服务端确认，
    // 真正传给 Service 的只有 password
    await resetUserPassword(
      userId,
      parsed.data.password,
      actor
    );

    return {
      success: true,
      message: "密码已重置，该用户需要重新登录",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 不能管理权限超出自身范围的用户
    if (error instanceof ProtectedUserScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 第三方登录创建的账号没有密码，属于业务结果而不是系统异常
    if (error instanceof CredentialAccountNotFoundError) {
      return {
        success: false,
        message: "该用户没有密码账号，无法重置密码",
      };
    }

    const code = prismaCode(error);

    if (code === "P2025") {
      return {
        success: false,
        message: "用户不存在或已被删除，请刷新列表",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "resetUserPasswordAction",
      error,
      { userId },
    );

    return {
      success: false,
      message: `重置密码失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员删除用户
export async function deleteUserAction(
  userId: string
): Promise<ActionResult> {
  const currentUser = await requireUser();

  // 必须有删除用户权限
  if (!(await can("user:delete"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 删除自己会立刻失去登录态，而且没有任何补救入口
  if (currentUser.id === userId) {
    return {
      success: false,
      message: "不能删除当前登录账号",
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await deleteUser(userId, actor);

    return {
      success: true,
      message: "用户已删除",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 不能管理权限超出自身范围的用户
    if (error instanceof ProtectedUserScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 不能删除最后一名启用的超级管理员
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

    // P2025：目标记录已经不存在
    if (code === "P2025") {
      return {
        success: false,
        message: "用户不存在或已被删除，请刷新列表",
      };
    }

    // P2003：外键约束失败，说明该用户已经产生业务数据
    if (code === "P2003") {
      return {
        success: false,
        message:
          "该用户已有关联业务数据，无法删除，请改为禁用",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "deleteUserAction",
      error,
      { userId },
    );

    return {
      success: false,
      message: `删除用户失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 管理员启用或禁用用户
export async function changeUserStatusAction(
  userId: string,
  input: unknown
): Promise<ActionResult> {
  // 必须先验证当前用户是否登录
  const currentUser = await requireUser();

  // 必须有修改账号状态权限
  if (!(await can("user:change_status"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 校验输入
  const parsed = changeUserStatusSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    // 获取操作人信息，用于审计
    const actor = await getAuditActor(currentUser);

    await changeUserStatus(
      userId,
      parsed.data.status,
      actor
    );

    return {
      success: true,
      message:
        parsed.data.status === "active"
          ? "用户已启用"
          : "用户已禁用",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 不能管理权限超出自身范围的用户
    if (error instanceof ProtectedUserScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 不能禁用最后一名启用的超级管理员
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

    // 用户不存在
    if (code === "P2025") {
      return {
        success: false,
        message: "用户不存在或已被删除，请刷新列表",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "changeUserStatusAction",
      error,
      {
        userId,
        status: parsed.data.status,
      },
    );

    return {
      success: false,
      message: `修改账号状态失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}
