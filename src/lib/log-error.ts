import "server-only";

import { randomUUID } from "node:crypto";
import { join } from "node:path";

import pino from "pino";

// 创建日志文件，并确保目录不存在时自动创建
const destination = pino.destination({
  dest: join(process.cwd(), "logs", "app.log"),
  mkdir: true,
  sync: true,
});

// 创建日志实例
export const logger = pino(
  {
    level: process.env.LOG_LEVEL ?? "info",

    // 使用 ISO 时间格式，方便直接阅读
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  destination,
);

// 将未知异常转换成 Error
function normalizeError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(String(error));
}

// 记录技术异常，返回错误编号
export function logError(
  scope: string,
  error: unknown,
  context: Record<string, unknown> = {},
) {
  const errorId = randomUUID().slice(0, 8);

  logger.error(
    {
      ...context,
      errorId,
      scope,
      err: normalizeError(error),
    },
    "操作失败",
  );

  return errorId;
}