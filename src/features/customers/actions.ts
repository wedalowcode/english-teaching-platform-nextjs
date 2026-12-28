"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/features/auth/session";

import { getAuditActor } from "@/features/audit/context";

import {
  can,
  PermissionDeniedError,
} from "@/features/permissions/access";

import { getFieldErrors } from "@/lib/form-errors";
import { prismaCode } from "@/lib/prisma-error";

import type { ActionResult } from "@/components/form/types";

import {
  createCustomer,
  searchCustomerOwners,
} from "./service";

import {
  CustomerOwnerScopeError,
  CustomerOwnerUnavailableError,
} from "./errors";

import {
  createCustomerSchema,
  customerOwnerSearchSchema,
} from "./schema";

import type { CustomerOwnerOption } from "./types";

// 搜索负责人
export async function searchCustomerOwnersAction(
  input: unknown,
): Promise<ActionResult<CustomerOwnerOption[]>> {
  // 验证登录状态
  await requireUser();

  // 检查新增客户权限
  if (!(await can("customer:create"))) {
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
    const users = await searchCustomerOwners(parsed.data);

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