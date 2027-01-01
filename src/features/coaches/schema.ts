import { z } from "zod";

import {
  COACH_PAGE_SIZES,
  COACH_SORT_FIELDS,
  
} from "./constants";

import {
  nameSchema,
  phoneSchema,
} from "@/features/users/schema";

import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
} from "@/features/auth/constants";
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

// 新增教练表单校验
export const createCoachSchema = z.object({
  // 教练业务姓名
  name: nameSchema,

  // 教练联系电话
  phone: phoneSchema.refine(
    (value) => value.length > 0,
    "请输入教练手机号",
  ),

  // 登录邮箱
  email: z
    .string()
    .trim()
    .pipe(z.email("请输入正确的邮箱地址"))
    .transform((value) => value.toLowerCase()),

  // 初始登录密码
  password: z
    .string()
    .min(
      PASSWORD_MIN_LENGTH,
      `密码至少需要${PASSWORD_MIN_LENGTH}位`,
    )
    .max(
      PASSWORD_MAX_LENGTH,
      `密码不能超过${PASSWORD_MAX_LENGTH}位`,
    ),

  // 所在学校
  school: z
    .string()
    .trim()
    .max(100, "学校名称不能超过100个字符"),
});

// 推导新增教练表单类型
export type CreateCoachValues = z.infer<
  typeof createCoachSchema
>;

// 修改教练资料校验
export const updateCoachSchema = z.object({
  // 教练业务姓名
  name: nameSchema,

  // 教练联系电话
  phone: phoneSchema.refine(
    (value) => value.length > 0,
    "请输入教练手机号",
  ),

  // 所在学校
  school: z
    .string()
    .trim()
    .max(100, "学校名称不能超过100个字符"),
});

// 推导修改教练表单类型
export type UpdateCoachValues = z.infer<
  typeof updateCoachSchema
>;