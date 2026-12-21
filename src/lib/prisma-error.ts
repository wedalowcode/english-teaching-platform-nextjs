// 获取 Prisma 错误代码
export function prismaCode(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error
  ) {
    return String(
      (error as { code: unknown }).code
    );
  }

  return undefined;
}