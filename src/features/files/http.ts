import "server-only";

import { PermissionDeniedError } from "@/features/permissions/access";
import { logError } from "@/lib/log-error";

import { AttachmentError } from "./errors";

export function toFailure(
  scope: string,
  error: unknown,
) {
  if (error instanceof AttachmentError) {
    return {
      message: error.message,
      status: error.status,
    };
  }

  if (error instanceof PermissionDeniedError) {
    return {
      message: "无权执行此操作",
      status: 403,
    };
  }

  const errorId = logError(scope, error);

  return {
    message: `操作失败（错误编号：${errorId}）`,
    status: 500,
  };
}