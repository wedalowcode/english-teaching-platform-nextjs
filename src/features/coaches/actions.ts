"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { can } from "@/features/permissions/access";

import {
  businessErrorRule,
  permissionDeniedRule,
  toActionFailure,
} from "@/lib/action-failure";

import { getFieldErrors } from "@/lib/form-errors";

import type {
  ActionResult,
} from "@/components/form/types";

import {
  createCoach,
} from "./service";

import {
  CoachAlreadyExistsError,
} from "./errors";

import {
  createCoachSchema,
} from "./schema";

// 创建教练
export async function createCoachAction(
  input: unknown,
): Promise<ActionResult> {
  // 必须先验证登录状态
  const currentUser = await requireUser();

  // 检查新增教练权限
  if (!(await can("coach:create"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 服务端重新校验输入
  const parsed = createCoachSchema.safeParse(input);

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

    // 调用 Service 创建教练
    await createCoach(parsed.data, actor);

    // 刷新教练列表对应的服务端缓存
    revalidatePath("/admin/coaches");

    return {
      success: true,
      message: "教练创建成功",
    };
  } catch (error) {
    return toActionFailure("createCoachAction", error, {
      fallbackMessage: "创建教练失败，请稍后重试",
      rules: [
        permissionDeniedRule,

        businessErrorRule(
          CoachAlreadyExistsError,
          () => ({
            success: false,
            message: "登录邮箱或教练手机号已经被使用",
            fieldErrors: {
              email: "请检查登录邮箱是否已经被使用",
              phone: "请检查教练手机号是否已经被使用",
            },
          }),
        ),
      ],
    });
  }
}