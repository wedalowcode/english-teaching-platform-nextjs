"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/features/auth/session";
import { getAuditActor } from "@/features/audit/context";
import { can } from "@/features/permissions/access";

import type { ActionResult } from "@/components/form/types";

import {
  businessErrorRule,
  permissionDeniedRule,
  prismaCodeRule,
  toActionFailure,
} from "@/lib/action-failure";

import { getFieldErrors } from "@/lib/form-errors";

import {
  getTrialApplicationProcessData,
  startTrialApplication,
  createStudentForTrialApplication,
  linkTrialApplicationStudent,
  scheduleTrialLesson,
  rejectTrialApplication,
} from "./service";

import {
  createStudentForTrialSchema,
  linkTrialStudentSchema,
  scheduleTrialLessonSchema,
  rejectTrialApplicationSchema,
} from "./schema";

import {
  TrialApplicationNotFoundError,
  TrialApplicationCannotProcessError,
  TrialApplicationStudentAlreadyAssignedError,
  TrialStudentNotFoundError,
  TrialApplicationStudentRequiredError,
  TrialCoachUnavailableError,
  TrialLessonScheduleConflictError,
  TrialLessonStartTimeError,
} from "./errors";

import type {
  TrialApplicationProcessData,
} from "./types";

// 统一检查申请编号
function isValidApplicationId(id: string) {
  return /^\d+$/.test(id);
}

// 查询办理详情，只读
export async function getTrialApplicationProcessDataAction(
  applicationId: string,
): Promise<ActionResult<TrialApplicationProcessData>> {
  await requireUser();

  if (!(await can("trial_application:review"))) {
    return {
      success: false,
      message: "无权处理试听申请",
    };
  }

  if (!isValidApplicationId(applicationId)) {
    return {
      success: false,
      message: "试听申请编号不正确",
    };
  }

  try {
    const data = await getTrialApplicationProcessData(applicationId);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return toActionFailure(
      "getTrialApplicationProcessDataAction",
      error,
      {
        fallbackMessage: "获取试听申请详情失败",
        rules: [
          permissionDeniedRule,
          businessErrorRule(TrialApplicationNotFoundError),
        ],
      },
    );
  }
}

// 开始办理
export async function startTrialApplicationAction(
  applicationId: string,
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!(await can("trial_application:review"))) {
    return {
      success: false,
      message: "无权处理试听申请",
    };
  }

  if (!isValidApplicationId(applicationId)) {
    return {
      success: false,
      message: "试听申请编号不正确",
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await startTrialApplication(applicationId, actor);

    revalidatePath("/admin/trial-applications");

    return {
      success: true,
      message: "已开始办理",
    };
  } catch (error) {
    return toActionFailure("startTrialApplicationAction", error, {
      fallbackMessage: "开始办理失败，请刷新后重试",
      rules: [
        permissionDeniedRule,
        businessErrorRule(TrialApplicationNotFoundError),
        businessErrorRule(TrialApplicationCannotProcessError),
        prismaCodeRule("P2034", "操作冲突，请刷新后重试"),
      ],
    });
  }
}

// 创建学生档案
export async function createStudentForTrialApplicationAction(
  applicationId: string,
  input: unknown,
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!(await can("trial_application:review"))) {
    return {
      success: false,
      message: "无权处理试听申请",
    };
  }

  if (!isValidApplicationId(applicationId)) {
    return {
      success: false,
      message: "试听申请编号不正确",
    };
  }

  const parsed = createStudentForTrialSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "学生信息不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await createStudentForTrialApplication(
      applicationId,
      parsed.data,
      actor,
    );

    revalidatePath("/admin/trial-applications");

    return {
      success: true,
      message: "学生档案创建成功",
    };
  } catch (error) {
    return toActionFailure(
      "createStudentForTrialApplicationAction",
      error,
      {
        fallbackMessage: "创建学生档案失败",
        rules: [
          permissionDeniedRule,
          businessErrorRule(TrialApplicationNotFoundError),
          businessErrorRule(TrialApplicationCannotProcessError),
          businessErrorRule(
            TrialApplicationStudentAlreadyAssignedError,
          ),
          prismaCodeRule("P2034", "操作冲突，请刷新后重试"),
        ],
      },
    );
  }
}

// 关联已有学生
export async function linkTrialApplicationStudentAction(
  applicationId: string,
  input: unknown,
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!(await can("trial_application:review"))) {
    return {
      success: false,
      message: "无权处理试听申请",
    };
  }

  if (!isValidApplicationId(applicationId)) {
    return {
      success: false,
      message: "试听申请编号不正确",
    };
  }

  const parsed = linkTrialStudentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "请选择学生",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await linkTrialApplicationStudent(
      applicationId,
      parsed.data.studentId,
      actor,
    );

    revalidatePath("/admin/trial-applications");

    return {
      success: true,
      message: "学生档案关联成功",
    };
  } catch (error) {
    return toActionFailure(
      "linkTrialApplicationStudentAction",
      error,
      {
        fallbackMessage: "关联学生失败",
        rules: [
          permissionDeniedRule,
          businessErrorRule(TrialApplicationNotFoundError),
          businessErrorRule(TrialApplicationCannotProcessError),
          businessErrorRule(
            TrialApplicationStudentAlreadyAssignedError,
          ),
          businessErrorRule(TrialStudentNotFoundError),
          prismaCodeRule("P2034", "操作冲突，请刷新后重试"),
        ],
      },
    );
  }
}

// 安排试听课程
export async function scheduleTrialLessonAction(
  applicationId: string,
  input: unknown,
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!(await can("trial_application:review"))) {
    return {
      success: false,
      message: "无权处理试听申请",
    };
  }

  if (!isValidApplicationId(applicationId)) {
    return {
      success: false,
      message: "试听申请编号不正确",
    };
  }

  const parsed = scheduleTrialLessonSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "排课信息不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await scheduleTrialLesson(
      applicationId,
      parsed.data,
      actor,
    );

    revalidatePath("/admin/trial-applications");
    revalidatePath("/admin/customers");

    return {
      success: true,
      message: "试听课程安排成功",
    };
  } catch (error) {
    return toActionFailure("scheduleTrialLessonAction", error, {
      fallbackMessage: "安排试听课程失败",
      rules: [
        permissionDeniedRule,
        businessErrorRule(TrialApplicationNotFoundError),
        businessErrorRule(TrialApplicationCannotProcessError),
        businessErrorRule(TrialApplicationStudentRequiredError),
        businessErrorRule(TrialCoachUnavailableError),
        businessErrorRule(TrialLessonScheduleConflictError),
        businessErrorRule(TrialLessonStartTimeError),
        prismaCodeRule("P2034", "排课发生并发冲突，请刷新后重试"),
      ],
    });
  }
}

// 无法安排试听
export async function rejectTrialApplicationAction(
  applicationId: string,
  input: unknown,
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!(await can("trial_application:review"))) {
    return {
      success: false,
      message: "无权处理试听申请",
    };
  }

  if (!isValidApplicationId(applicationId)) {
    return {
      success: false,
      message: "试听申请编号不正确",
    };
  }

  const parsed = rejectTrialApplicationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "请填写无法安排的原因",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await rejectTrialApplication(
      applicationId,
      parsed.data,
      actor,
    );

    revalidatePath("/admin/trial-applications");

    return {
      success: true,
      message: "申请已标记为无法安排",
    };
  } catch (error) {
    return toActionFailure(
      "rejectTrialApplicationAction",
      error,
      {
        fallbackMessage: "操作失败，请稍后重试",
        rules: [
          permissionDeniedRule,
          businessErrorRule(TrialApplicationNotFoundError),
          businessErrorRule(TrialApplicationCannotProcessError),
          prismaCodeRule("P2034", "操作冲突，请刷新后重试"),
        ],
      },
    );
  }
}