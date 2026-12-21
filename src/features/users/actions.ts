"use server";

import { requireUser } from "@/features/auth/session";

import {
  createUser,
  EmailAlreadyUsedError,
} from "./service";

import { createUserSchema } from "./schema";

import type { ActionResult } from "@/components/form/types";

// 管理员创建用户
export async function createUserAction(
  input: unknown
): Promise<ActionResult> {
  // 身份验证放在 try 外面
  // 避免 redirect 被普通 catch 捕获
  await requireUser();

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
    await createUser(parsed.data);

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

    console.error("创建用户失败：", error);

    return {
      success: false,
      message: "创建用户失败，请稍后重试",
    };
  }
}
