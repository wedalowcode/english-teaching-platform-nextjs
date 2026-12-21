// 将 Zod 校验错误转换为表单字段错误
export function getFieldErrors(error: {
  issues: {
    path: PropertyKey[];
    message: string;
  }[];
}) {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".");

    fieldErrors[key] ??= issue.message;
  }

  return fieldErrors;
}