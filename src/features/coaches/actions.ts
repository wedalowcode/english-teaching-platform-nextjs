"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { can } from "@/features/permissions/access";

import {
  businessErrorRule,
  permissionDeniedRule,
  prismaCodeRule,
  toActionFailure,
} from "@/lib/action-failure";

import { getFieldErrors } from "@/lib/form-errors";

import type {
  ActionResult,
} from "@/components/form/types";

import {
  createCoach,
  updateCoach,
} from "./service";

import {
  CoachAlreadyExistsError,
  CoachPhoneAlreadyExistsError,
  CoachNotFoundError,
} from "./errors";

import {
  createCoachSchema,
  updateCoachSchema,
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

// 修改教练
export async function updateCoachAction(
  coachId: string,
  input: unknown,
): Promise<ActionResult> {
  // 必须先验证登录状态
  const currentUser = await requireUser();

  // 检查修改教练权限
  if (!(await can("coach:update"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 校验教练 ID
  if (!/^\d+$/.test(coachId)) {
    return {
      success: false,
      message: "教练编号不正确",
    };
  }

  // 服务端重新校验输入
  const parsed = updateCoachSchema.safeParse(input);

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

    // 调用 Service 修改教练
    await updateCoach(
      coachId,
      parsed.data,
      actor,
    );

    // 刷新教练列表
    revalidatePath("/admin/coaches");

    return {
      success: true,
      message: "教练资料修改成功",
    };
  } catch (error) {
    return toActionFailure("updateCoachAction", error, {
      fallbackMessage: "修改教练失败，请稍后重试",
      context: { coachId },
      rules: [
        permissionDeniedRule,

        businessErrorRule(
          CoachNotFoundError,
        ),

        businessErrorRule(
          CoachPhoneAlreadyExistsError,
          () => ({
            success: false,
            message: "教练手机号已经被使用",
            fieldErrors: {
              phone: "该手机号已被其他教练使用",
            },
          }),
        ),

        prismaCodeRule("P2034", "操作冲突，请稍后重试"),

        prismaCodeRule("P2025", "教练不存在或已被删除，请刷新列表"),
      ],
    });
  }
}