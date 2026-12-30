import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  // 当前只处理 Node.js 运行时
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  // 动态导入，避免在其他运行时加载 Node.js 文件模块
  const { logError } = await import("@/lib/log-error");

  // 提取 Next.js 提供的错误摘要
  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : undefined;

  // 不记录 URL 查询参数，避免意外记录敏感信息
  const path = request.path.split("?")[0];

  logError("request", error, {
    path,
    method: request.method,
    route: context.routePath,
    routeType: context.routeType,
    digest,
  });
};