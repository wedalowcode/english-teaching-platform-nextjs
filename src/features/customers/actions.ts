"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { CustomerHasAttachmentsError } from "@/features/files/errors";

import { can } from "@/features/permissions/access";

import {
  businessErrorRule,
  permissionDeniedRule,
  prismaCodeRule,
  toActionFailure,
} from "@/lib/action-failure";
import { getFieldErrors } from "@/lib/form-errors";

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
  createTrialApplication,
  searchTrialApplicationCustomers,
} from "./service";

import {
  CustomerOwnerScopeError,
  CustomerOwnerUnavailableError,
  CustomerNotFoundError,
  CustomerHasFollowUpsError,
  CustomerHasStageLogsError,
  CustomerStageTransitionError,
  CustomerLostError,
  TrialApplicationPendingError,
} from "./errors";

import {
  changeCustomerStageSchema,
  createCustomerFollowUpSchema,
  createCustomerSchema,
  customerOwnerSearchSchema,
  updateCustomerSchema,
  createTrialApplicationSchema,
} from "./schema";

import type {
  CustomerFollowUpListRow,
  CustomerOwnerOption,
  CustomerStageLogRow,
} from "./types";
import type { CustomerStage } from "./constants";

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
    return toActionFailure("searchCustomerOwnersAction", error, {
      fallbackMessage: "搜索负责人失败，请稍后重试",
      rules: [permissionDeniedRule],
    });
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
    return toActionFailure("createCustomerAction", error, {
      fallbackMessage: "创建客户失败，请稍后重试",
      rules: [
        // 权限不足
        permissionDeniedRule,
        // 当前数据范围不允许分配给其他人
        businessErrorRule(CustomerOwnerScopeError),
        // 负责人不存在或已被禁用
        businessErrorRule(CustomerOwnerUnavailableError),
      ],
    });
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

    await updateCustomer(customerId, parsed.data, actor);

    revalidatePath("/admin/customers");

    return {
      success: true,
      message: "客户修改成功",
    };
  } catch (error) {
    return toActionFailure("updateCustomerAction", error, {
      fallbackMessage: "修改客户失败，请稍后重试",
      context: { customerId },
      rules: [
        permissionDeniedRule,
        businessErrorRule(CustomerNotFoundError),
        businessErrorRule(CustomerOwnerScopeError),
        businessErrorRule(CustomerOwnerUnavailableError),
        prismaCodeRule("P2034", "操作冲突，请稍后重试"),
        prismaCodeRule("P2025", "客户不存在或已被删除，请刷新列表"),
      ],
    });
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
    return toActionFailure("deleteCustomerAction", error, {
      fallbackMessage: "删除客户失败，请稍后重试",
      context: { customerId },
      rules: [
        permissionDeniedRule,
        businessErrorRule(CustomerNotFoundError),
        businessErrorRule(CustomerHasFollowUpsError),
        businessErrorRule(CustomerHasStageLogsError),
        businessErrorRule(CustomerHasAttachmentsError),
        prismaCodeRule("P2034", "操作冲突，请稍后重试"),
        prismaCodeRule("P2025", "客户不存在或已被删除，请刷新列表"),
        prismaCodeRule("P2003", "该客户存在关联数据，无法删除"),
      ],
    });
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
    return toActionFailure("listCustomerFollowUpsAction", error, {
      fallbackMessage: "获取跟进记录失败，请稍后重试",
      context: { customerId },
      rules: [permissionDeniedRule, businessErrorRule(CustomerNotFoundError)],
    });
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

    await createCustomerFollowUp(customerId, parsed.data, actor);

    revalidatePath("/admin/customers");

    return {
      success: true,
      message: "跟进记录添加成功",
    };
  } catch (error) {
    return toActionFailure("createCustomerFollowUpAction", error, {
      fallbackMessage: "新增跟进记录失败，请稍后重试",
      context: { customerId },
      rules: [
        permissionDeniedRule,
        businessErrorRule(CustomerNotFoundError),
        prismaCodeRule("P2034", "操作冲突，请稍后重试"),
      ],
    });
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
    return toActionFailure("changeCustomerStageAction", error, {
      fallbackMessage: "变更客户阶段失败，请稍后重试",
      context: { customerId: parsed.data.customerId },
      rules: [
        permissionDeniedRule,
        businessErrorRule(CustomerNotFoundError),
        businessErrorRule(CustomerStageTransitionError),
        prismaCodeRule("P2034", "操作冲突，请稍后重试"),
        prismaCodeRule("P2025", "客户不存在或已被删除，请刷新列表"),
      ],
    });
  }
}

// 查询客户阶段与阶段变更历史
export async function listCustomerStageLogsAction(customerId: string): Promise<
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
    return toActionFailure("listCustomerStageLogsAction", error, {
      fallbackMessage: "获取阶段历史失败，请稍后重试",
      context: { customerId },
      rules: [permissionDeniedRule, businessErrorRule(CustomerNotFoundError)],
    });
  }
}

// 提交试听申请
export async function createTrialApplicationAction(
  customerId: string,
  input: unknown,
): Promise<ActionResult> {
  // 验证登录状态
  const currentUser = await requireUser();

  // 检查提交试听申请权限
  if (!(await can("customer:apply_trial"))) {
    return {
      success: false,
      message: "无权提交试听申请",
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
  const parsed = createTrialApplicationSchema.safeParse(input);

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

    // 调用 Service 创建申请
    await createTrialApplication(customerId, parsed.data, actor);

    // 刷新客户列表
    revalidatePath("/admin/customers");
    // 刷新试听申请列表
    revalidatePath("/admin/trial-applications");
    return {
      success: true,
      message: "试听申请提交成功",
    };
  } catch (error) {
    return toActionFailure("createTrialApplicationAction", error, {
      fallbackMessage: "提交试听申请失败，请稍后重试",
      context: {
        customerId,
      },
      rules: [
        permissionDeniedRule,
        businessErrorRule(CustomerNotFoundError),
        businessErrorRule(CustomerLostError),
        businessErrorRule(TrialApplicationPendingError),
        prismaCodeRule("P2034", "操作冲突，请稍后重试"),
        prismaCodeRule("P2025", "客户不存在或已被删除，请刷新列表"),
      ],
    });
  }
}

// 搜索本人负责的客户，用于提交试听申请
export async function searchTrialApplicationCustomersAction(
  input: unknown,
): Promise<ActionResult<CustomerOwnerOption[]>> {
  // 验证登录状态
  await requireUser();

  // 检查提交试听申请权限
  if (!(await can("customer:apply_trial"))) {
    return {
      success: false,
      message: "无权搜索客户",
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
    const customers = await searchTrialApplicationCustomers(parsed.data);

    return {
      success: true,
      data: customers,
    };
  } catch (error) {
    return toActionFailure("searchTrialApplicationCustomersAction", error, {
      fallbackMessage: "搜索客户失败，请稍后重试",
      rules: [permissionDeniedRule],
    });
  }
}
