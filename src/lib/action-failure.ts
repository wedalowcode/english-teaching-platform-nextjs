import "server-only";

import { PermissionDeniedError } from "@/features/permissions/access";
import { logError } from "@/lib/log-error";
import { prismaCode } from "@/lib/prisma-error";

// Action 失败时返回给客户端的结果
type FailureResult = {
  success: false;
  message: string;
  fieldErrors?: Record<string, string>;
};

// 单条异常匹配规则
type ErrorRule = {
  // 判断异常是否命中该规则
  match: (error: unknown, code: string | undefined) => boolean;
  // 命中后返回给客户端的结果
  toResult: (error: unknown) => FailureResult;
};

type ToActionFailureOptions = {
  // 未知异常的兜底提示，返回时会自动追加错误编号
  fallbackMessage: string;
  // 记录技术日志时附带的定位上下文
  context?: Record<string, unknown>;
  // 按顺序匹配的业务异常和 Prisma 错误码
  rules?: ErrorRule[];
};

// 业务异常规则：默认直接返回异常自身的 message
export function businessErrorRule<E extends Error>(
  ErrorClass: new (...args: never[]) => E,
  toResult?: (error: E) => FailureResult,
): ErrorRule {
  return {
    match: (error) => error instanceof ErrorClass,
    toResult: (error) => {
      const instance = error as E;

      return toResult
        ? toResult(instance)
        : {
            success: false,
            message: instance.message,
          };
    },
  };
}

// Prisma 错误码规则
export function prismaCodeRule(code: string, message: string): ErrorRule {
  return {
    match: (_error, currentCode) => currentCode === code,
    toResult: () => ({
      success: false,
      message,
    }),
  };
}

// 权限不足规则
export const permissionDeniedRule: ErrorRule = {
  match: (error) => error instanceof PermissionDeniedError,
  toResult: () => ({
    success: false,
    message: "无权执行此操作",
  }),
};

// 统一的 Action 异常转换：
// 已知业务异常和 Prisma 错误码正常返回，未知异常才记录技术日志
export function toActionFailure(
  scope: string,
  error: unknown,
  options: ToActionFailureOptions,
): FailureResult {
  const code = prismaCode(error);

  const matched = options.rules?.find((rule) => rule.match(error, code));

  if (matched) {
    return matched.toResult(error);
  }

  const errorId = logError(scope, error, options.context);

  return {
    success: false,
    message: `${options.fallbackMessage}（错误编号：${errorId}）`,
  };
}
