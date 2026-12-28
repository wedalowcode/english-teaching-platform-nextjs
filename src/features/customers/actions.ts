"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import { can, PermissionDeniedError } from "@/features/permissions/access";

import { getFieldErrors } from "@/lib/form-errors";
import { prismaCode } from "@/lib/prisma-error";

import type { ActionResult } from "@/components/form/types";

import { createCustomer, searchCustomerOwners, updateCustomer,deleteCustomer, } from "./service";

import {
  CustomerOwnerScopeError,
  CustomerOwnerUnavailableError,
  CustomerNotFoundError,
  CustomerHasFollowUpsError,
} from "./errors";

import { createCustomerSchema, customerOwnerSearchSchema, updateCustomerSchema } from "./schema";

import type { CustomerOwnerOption } from "./types";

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

    const code = prismaCode(error);

    console.error("searchCustomerOwnersAction failed", {
      code,
    });

    return {
      success: false,
      message: "搜索负责人失败，请稍后重试",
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

    const code = prismaCode(error);

    console.error("createCustomerAction failed", {
      code,
    });

    return {
      success: false,
      message: "创建客户失败，请稍后重试",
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

    console.error("updateCustomerAction failed", {
      customerId,
      code,
    });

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

    return {
      success: false,
      message: "修改客户失败，请稍后重试",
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

    const code = prismaCode(error);

    console.error("deleteCustomerAction failed", {
      customerId,
      code,
    });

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

    return {
      success: false,
      message: "删除客户失败，请稍后重试",
    };
  }
}