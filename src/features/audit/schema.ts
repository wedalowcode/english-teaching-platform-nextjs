import { z } from "zod";

import { AUDIT_ACTION_VALUES } from "./constants";

// 校验日期格式
function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  // 用 UTC 构造日期，避免时区换算导致日期差一天
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// 审计日志列表查询参数
export const auditLogListParamsSchema = z
  .object({
    // 当前页码
    page: z.coerce.number().int().min(1).default(1),

    // 每页数量
    pageSize: z.coerce
      .number()
      .pipe(z.union([z.literal(10), z.literal(20), z.literal(50)]))
      .default(10),

    // 搜索关键词
    q: z.string().trim().max(100).default(""),

    // 操作类型
    action: z
      .enum(AUDIT_ACTION_VALUES)
      .or(z.literal(""))
      .default(""),

    // 操作结果
    outcome: z
      .enum(["success", "denied", "failed"])
      .or(z.literal(""))
      .default(""),

    // 开始日期
    startDate: z
      .string()
      .refine(
        (value) => value === "" || isValidDate(value),
        "开始日期不正确",
      )
      .default(""),

    // 结束日期
    endDate: z
      .string()
      .refine(
        (value) => value === "" || isValidDate(value),
        "结束日期不正确",
      )
      .default(""),
  })
  .refine(
    (values) =>
      !values.startDate ||
      !values.endDate ||
      values.startDate <= values.endDate,
    {
      message: "结束日期不能早于开始日期",
      path: ["endDate"],
    },
  );

// 根据 Schema 推导查询参数类型
export type AuditLogListParams = z.infer<
  typeof auditLogListParamsSchema
>;