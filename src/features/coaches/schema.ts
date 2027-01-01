import { z } from "zod";

import {
  COACH_PAGE_SIZES,
  COACH_SORT_FIELDS,
  
} from "./constants";
// 教练列表查询参数
export const coachListParamsSchema = z.object({
  // 当前页码
  page: z.coerce.number().int().min(1).default(1),

  // 每页数量，只允许 10、20、50
  pageSize: z.coerce
    .number()
    .pipe(
      z.union([
        z.literal(COACH_PAGE_SIZES[0]),
        z.literal(COACH_PAGE_SIZES[1]),
        z.literal(COACH_PAGE_SIZES[2]),
      ]),
    )
    .default(10),

  // 搜索关键词
  q: z.string().trim().max(100).default(""),

  // 教练状态
  status: z.enum(["active", "disabled"]).optional(),

  // 排序字段
  sort: z.enum(COACH_SORT_FIELDS).default("createdAt"),

  // 排序方向
  order: z.enum(["asc", "desc"]).default("desc"),
});

// 推导查询参数类型
export type CoachListParams = z.infer<
  typeof coachListParamsSchema
>;