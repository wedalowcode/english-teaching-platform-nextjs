import { z } from "zod";

// 角色列表查询参数
export const roleListParamsSchema = z.object({
  // 当前页码
  page: z.coerce.number().int().min(1).default(1),

  // 每页数量
  pageSize: z
    .coerce
    .number()
    .pipe(
      z.union([
        z.literal(10),
        z.literal(20),
        z.literal(50),
      ])
    )
    .default(10),

  // 搜索关键词
  q: z.string().trim().max(100).default(""),

  // 排序字段
  sort: z
    .enum(["name", "code", "createdAt"])
    .default("createdAt"),

  // 排序方向
  order: z.enum(["asc", "desc"]).default("desc"),
});

// 根据 Schema 推导 TypeScript 类型
export type RoleListParams = z.infer<
  typeof roleListParamsSchema
>;