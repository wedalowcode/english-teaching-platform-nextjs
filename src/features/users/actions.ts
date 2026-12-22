"use server";

import {
  requireUser,
  isAdmin,
} from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { getFieldErrors } from "@/lib/form-errors";
import { prismaCode } from "@/lib/prisma-error";

import {
  createUser,
  EmailAlreadyUsedError,
  updateUser,
  CredentialAccountNotFoundError,
  resetUserPassword,
  deleteUser,
  ProtectedAdminError,
  changeUserStatus,
  ProtectedAdminStatusError,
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

  // 只有管理员可以创建用户
  if (!isAdmin(currentUser)) {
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

    // 不打印整个异常对象，避免带出 SQL 参数
    console.error("createUserAction failed", {
      code: prismaCode(error),
    });

    return {
      success: false,
      message: "创建用户失败，请稍后重试",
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

  // 只有管理员可以修改用户资料
  if (!isAdmin(currentUser)) {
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
    const code = prismaCode(error);

    // 只记录必要上下文和错误码，不打印整个异常对象
    console.error("updateUserAction failed", {
      userId,
      code,
    });

    // P2025：记录不存在，通常是列表已经过期
    if (code === "P2025") {
      return {
        success: false,
        message: "用户不存在或已被删除，请刷新列表",
      };
    }

    return {
      success: false,
      message: "修改用户失败，请稍后重试",
    };
  }
}

// 管理员重置用户密码
export async function resetUserPasswordAction(
  userId: string,
  input: ResetUserPasswordValues
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!isAdmin(currentUser)) {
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
    // 第三方登录创建的账号没有密码，属于业务结果而不是系统异常
    if (error instanceof CredentialAccountNotFoundError) {
      return {
        success: false,
        message: "该用户没有密码账号，无法重置密码",
      };
    }

    const code = prismaCode(error);

    console.error("resetUserPasswordAction failed", {
      userId,
      code,
    });

    if (code === "P2025") {
      return {
        success: false,
        message: "用户不存在或已被删除，请刷新列表",
      };
    }

    return {
      success: false,
      message: "重置密码失败，请稍后重试",
    };
  }
}

// 管理员删除用户
export async function deleteUserAction(
  userId: string
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!isAdmin(currentUser)) {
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
    // 业务错误先判断，它没有 Prisma 错误码
    if (error instanceof ProtectedAdminError) {
      return {
        success: false,
        message: "不能删除管理员白名单中的账号",
      };
    }

    const code = prismaCode(error);

    console.error("deleteUserAction failed", {
      userId,
      code,
    });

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

    return {
      success: false,
      message: "删除用户失败，请稍后重试",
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

  // 只有管理员可以修改其他用户的账号状态
  if (!isAdmin(currentUser)) {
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
    // 管理员白名单账号不能被禁用
    if (error instanceof ProtectedAdminStatusError) {
      return {
        success: false,
        message: "不能禁用管理员账号",
      };
    }

    const code = prismaCode(error);

    console.error("changeUserStatusAction failed", {
      userId,
      status: parsed.data.status,
      code,
    });

    // 用户不存在
    if (code === "P2025") {
      return {
        success: false,
        message: "用户不存在或已被删除，请刷新列表",
      };
    }

    return {
      success: false,
      message: "修改账号状态失败，请稍后重试",
    };
  }
}
