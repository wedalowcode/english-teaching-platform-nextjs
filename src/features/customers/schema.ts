import { z } from "zod";

import {
  CUSTOMER_PAGE_SIZES,
  CUSTOMER_SORT_FIELDS,
} from "./constants";

// 客户列表查询参数
export const customerListParamsSchema = z.object({
  // 当前页码
  page: z.coerce.number().int().min(1).default(1),

  // 每页数量
  pageSize: z.coerce
    .number()
    .pipe(
      z.union([
        z.literal(CUSTOMER_PAGE_SIZES[0]),
        z.literal(CUSTOMER_PAGE_SIZES[1]),
        z.literal(CUSTOMER_PAGE_SIZES[2]),
      ]),
    )
    .default(10),

  // 搜索关键词
  q: z.string().trim().max(100).default(""),

  // 排序字段
  sort: z.enum(CUSTOMER_SORT_FIELDS).default("createdAt"),

  // 排序方向
  order: z.enum(["asc", "desc"]).default("desc"),
});

// 推导查询参数类型
export type CustomerListParams = z.infer<
  typeof customerListParamsSchema
>;