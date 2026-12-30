"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { can, PermissionDeniedError } from "@/features/permissions/access";

import { getFieldErrors } from "@/lib/form-errors";
import { prismaCode } from "@/lib/prisma-error";

import type { ActionResult } from "@/components/form/types";

import {
  changeCustomerStage,
  createCustomer,
  createCustomerFollowUp,
  deleteCustomer,
  listCustomerFollowUps,
  searchCustomerOwners,
  updateCustomer,
  listCustomerStageLogs,
} from "./service";

import {
  CustomerOwnerScopeError,
  CustomerOwnerUnavailableError,
  CustomerNotFoundError,
  CustomerHasFollowUpsError,
  CustomerHasStageLogsError,
  CustomerStageTransitionError,
} from "./errors";

import {
  changeCustomerStageSchema,
  createCustomerFollowUpSchema,
  createCustomerSchema,
  customerOwnerSearchSchema,
  updateCustomerSchema,
} from "./schema";

import type {
  CustomerFollowUpListRow,
  CustomerOwnerOption,
  CustomerStageLogRow,
} from "./types";
import type { CustomerStage } from "./constants";

import { logError } from "@/lib/log-error";
// 搜索负责人
export async function searchCustomerOwnersAction(
  input: unknown,
  permission: "customer:create" | "customer:update" = "customer:create",
): Promise<ActionResult<CustomerOwnerOption[]>> {
  // 验证登录状态
  await requireUser();

  // 检查新增客户权限
  if (permission !== "customer:create" && permission !== "customer:update") {
    return {
      success: false,
      message: "无效的操作类型",
    };
  }

  if (!(await can(permission))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 校验搜索参数
  const parsed = customerOwnerSearchSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "搜索条件不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const users = await searchCustomerOwners(parsed.data, permission);
    return {
      success: true,
      data: users,
    };
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError("searchCustomerOwnersAction", error);

    return {
      success: false,
      message: `搜索负责人失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 创建客户
export async function createCustomerAction(
  input: unknown,
): Promise<ActionResult> {
  // 验证登录状态
  const currentUser = await requireUser();

  // 检查新增客户权限
  if (!(await can("customer:create"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 校验表单数据
  const parsed = createCustomerSchema.safeParse(input);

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

    // 调用 Service 创建客户
    await createCustomer(parsed.data, actor);

    // 刷新客户列表对应的服务端缓存
    revalidatePath("/admin/customers");

    return {
      success: true,
      message: "客户创建成功",
    };
  } catch (error) {
    // 权限不足
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    // 当前数据范围不允许分配给其他人
    if (error instanceof CustomerOwnerScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 负责人不存在或已被禁用
    if (error instanceof CustomerOwnerUnavailableError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError("createCustomerAction", error);

    return {
      success: false,
      message: `创建客户失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 修改客户
export async function updateCustomerAction(
  customerId: string,
  input: unknown,
): Promise<ActionResult> {
  // 验证登录状态
  const currentUser = await requireUser();

  // 检查修改客户权限
  if (!(await can("customer:update"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 校验客户 ID
  if (!/^\d+$/.test(customerId)) {
    return {
      success: false,
      message: "客户编号不正确",
    };
  }

  // 校验表单数据
  const parsed = updateCustomerSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await updateCustomer(
      customerId,
      parsed.data,
      actor,
    );

    revalidatePath("/admin/customers");

    return {
      success: true,
      message: "客户修改成功",
    };
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    if (error instanceof CustomerNotFoundError) {
      return {
        success: false,
        message: error.message,
      };
    }

    if (error instanceof CustomerOwnerScopeError) {
      return {
        success: false,
        message: error.message,
      };
    }

    if (error instanceof CustomerOwnerUnavailableError) {
      return {
        success: false,
        message: error.message,
      };
    }

    const code = prismaCode(error);

    if (code === "P2034") {
      return {
        success: false,
        message: "操作冲突，请稍后重试",
      };
    }

    if (code === "P2025") {
      return {
        success: false,
        message: "客户不存在或已被删除，请刷新列表",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "updateCustomerAction",
      error,
      { customerId },
    );

    return {
      success: false,
      message: `修改客户失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 删除客户
export async function deleteCustomerAction(
  customerId: string,
): Promise<ActionResult> {
  // 验证登录状态
  const currentUser = await requireUser();

  // 检查删除客户权限
  if (!(await can("customer:delete"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  // 校验客户 ID
  if (!/^\d+$/.test(customerId)) {
    return {
      success: false,
      message: "客户编号不正确",
    };
  }

  try {
    // 获取审计操作人
    const actor = await getAuditActor(currentUser);

    // 调用 Service 删除客户
    await deleteCustomer(customerId, actor);

    // 刷新客户列表
    revalidatePath("/admin/customers");

    return {
      success: true,
      message: "客户删除成功",
    };
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    if (error instanceof CustomerNotFoundError) {
      return {
        success: false,
        message: error.message,
      };
    }

    if (error instanceof CustomerHasFollowUpsError) {
      return {
        success: false,
        message: error.message,
      };
    }

    if (error instanceof CustomerHasStageLogsError) {
      return {
        success: false,
        message: error.message,
      };
    }

    const code = prismaCode(error);

    if (code === "P2034") {
      return {
        success: false,
        message: "操作冲突，请稍后重试",
      };
    }

    if (code === "P2025") {
      return {
        success: false,
        message: "客户不存在或已被删除，请刷新列表",
      };
    }

    if (code === "P2003") {
      return {
        success: false,
        message: "该客户存在关联数据，无法删除",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "deleteCustomerAction",
      error,
      { customerId },
    );

    return {
      success: false,
      message: `删除客户失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

export async function listCustomerFollowUpsAction(
  customerId: string,
): Promise<ActionResult<CustomerFollowUpListRow[]>> {
  await requireUser();

  if (!/^\d+$/.test(customerId)) {
    return {
      success: false,
      message: "客户编号不正确",
    };
  }

  if (!(await can("customer:read"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  try {
    const rows = await listCustomerFollowUps(customerId);

    return {
      success: true,
      data: rows,
    };
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    if (error instanceof CustomerNotFoundError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "listCustomerFollowUpsAction",
      error,
      { customerId },
    );

    return {
      success: false,
      message: `获取跟进记录失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

export async function createCustomerFollowUpAction(
  customerId: string,
  input: unknown,
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!(await can("customer:follow"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  if (!/^\d+$/.test(customerId)) {
    return {
      success: false,
      message: "客户编号不正确",
    };
  }

  const parsed = createCustomerFollowUpSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await createCustomerFollowUp(
      customerId,
      parsed.data,
      actor,
    );

    revalidatePath("/admin/customers");

    return {
      success: true,
      message: "跟进记录添加成功",
    };
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    if (error instanceof CustomerNotFoundError) {
      return {
        success: false,
        message: error.message,
      };
    }

    const code = prismaCode(error);

    if (code === "P2034") {
      return {
        success: false,
        message: "操作冲突，请稍后重试",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "createCustomerFollowUpAction",
      error,
      { customerId },
    );

    return {
      success: false,
      message: `新增跟进记录失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 变更客户阶段
export async function changeCustomerStageAction(
  input: unknown,
): Promise<ActionResult> {
  const currentUser = await requireUser();

  if (!(await can("customer:follow"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  const parsed = changeCustomerStageSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "提交的数据不正确",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    const actor = await getAuditActor(currentUser);

    await changeCustomerStage(parsed.data, actor);

    revalidatePath("/admin/customers");

    return {
      success: true,
      message: "客户阶段变更成功",
    };
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    if (
      error instanceof CustomerNotFoundError ||
      error instanceof CustomerStageTransitionError
    ) {
      return {
        success: false,
        message: error.message,
      };
    }

    const code = prismaCode(error);

    if (code === "P2034") {
      return {
        success: false,
        message: "操作冲突，请稍后重试",
      };
    }

    if (code === "P2025") {
      return {
        success: false,
        message: "客户不存在或已被删除，请刷新列表",
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "changeCustomerStageAction",
      error,
      { customerId: parsed.data.customerId },
    );

    return {
      success: false,
      message: `变更客户阶段失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}

// 查询客户阶段与阶段变更历史
export async function listCustomerStageLogsAction(
  customerId: string,
): Promise<
  ActionResult<{
    stage: CustomerStage;
    rows: CustomerStageLogRow[];
  }>
> {
  await requireUser();

  if (!/^\d+$/.test(customerId)) {
    return {
      success: false,
      message: "客户编号不正确",
    };
  }

  if (!(await can("customer:read"))) {
    return {
      success: false,
      message: "无权执行此操作",
    };
  }

  try {
    const data = await listCustomerStageLogs(customerId);

    return {
      success: true,
      data,
    };
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return {
        success: false,
        message: "无权执行此操作",
      };
    }

    if (error instanceof CustomerNotFoundError) {
      return {
        success: false,
        message: error.message,
      };
    }

    // 到这里仍无法识别，说明是未知异常
    const errorId = logError(
      "listCustomerStageLogsAction",
      error,
      { customerId },
    );

    return {
      success: false,
      message: `获取阶段历史失败，请稍后重试（错误编号：${errorId}）`,
    };
  }
}