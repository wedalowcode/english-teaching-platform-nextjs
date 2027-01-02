import { z } from "zod";

import {
  CUSTOMER_PAGE_SIZES,
  CUSTOMER_SORT_FIELDS,
  CUSTOMER_STAGE_VALUES,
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

  followUp: z.enum(["today"]).optional(),

  // 阶段筛选
  stage: z.enum(CUSTOMER_STAGE_VALUES).optional(),
});

// 推导查询参数类型
export type CustomerListParams = z.infer<typeof customerListParamsSchema>;

// 新增客户表单校验
export const createCustomerSchema = z.object({
  // 客户姓名
  name: z
    .string()
    .trim()
    .min(2, "客户姓名至少需要2个字符")
    .max(50, "客户姓名不能超过50个字符"),

  // 联系电话
  phone: z
    .string()
    .trim()
    .min(1, "请输入联系电话")
    .max(20, "联系电话不能超过20个字符")
    .regex(/^[0-9+\-() ]+$/, "联系电话只能包含数字、空格、加号、括号和连字符")
    .refine(
      (value) => (value.match(/[0-9]/g)?.length ?? 0) >= 7,
      "联系电话至少需要7位数字",
    ),

  // 客户来源
  source: z.enum(["douyin", "wechat_video", "referral", "other"]),

  // 客户负责人
  ownerId: z.string().min(1, "请选择客户负责人"),
});

// 负责人搜索参数，关键字为空时返回默认候选人
export const customerOwnerSearchSchema = z.object({
  q: z.string().trim().max(50),
});

// 推导新增客户表单类型
export type CreateCustomerValues = z.infer<typeof createCustomerSchema>;

// 推导负责人搜索参数类型
export type CustomerOwnerSearchParams = z.infer<
  typeof customerOwnerSearchSchema
>;

// 修改客户表单校验
export const updateCustomerSchema = createCustomerSchema;

// 推导修改客户表单类型
export type UpdateCustomerValues = z.infer<typeof updateCustomerSchema>;

// 跟进方式
export const CUSTOMER_FOLLOW_UP_METHODS = [
  "phone",
  "wechat",
  "visit",
  "other",
] as const;

// 新增跟进记录校验
export const createCustomerFollowUpSchema = z.object({
  method: z.enum(CUSTOMER_FOLLOW_UP_METHODS),

  content: z
    .string()
    .trim()
    .min(1, "请输入跟进内容")
    .max(5000, "跟进内容不能超过5000个字符"),

  // 接收 ISO 时间字符串，空字符串表示不设置下次跟进时间
  nextFollowAt: z.union([z.literal(""), z.iso.datetime({ offset: true })]),
});

export type CreateCustomerFollowUpValues = z.infer<
  typeof createCustomerFollowUpSchema
>;

// 推导跟进方式联合类型
export type CustomerFollowUpMethod =
  (typeof CUSTOMER_FOLLOW_UP_METHODS)[number];

// 跟进表单校验：表单里是不带时区的本地时间字符串
export const customerFollowUpFormSchema = createCustomerFollowUpSchema.extend({
  nextFollowAt: z.string(),
});

export const changeCustomerStageSchema = z
  .object({
    customerId: z.string().min(1),
    toStage: z.enum(CUSTOMER_STAGE_VALUES),
    reason: z.string().max(500).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.toStage === "lost" && !values.reason?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "流失时必须填写原因",
      });
    }
  });

export type ChangeCustomerStageValues = z.infer<
  typeof changeCustomerStageSchema
>;

// 提交试听申请校验
export const createTrialApplicationSchema = z.object({
  // 学生姓名
  studentName: z
    .string()
    .trim()
    .min(1, "请输入学生姓名")
    .max(50, "学生姓名不能超过50个字符"),

  // 学生年级
  studentGrade: z
    .string()
    .trim()
    .min(1, "请输入学生年级")
    .max(50, "学生年级不能超过50个字符"),

  // 期望试听时间
  preferredTime: z
    .string()
    .trim()
    .min(1, "请填写期望试听时间")
    .max(200, "期望试听时间不能超过200个字符"),

  // 其他要求
  remark: z
    .string()
    .trim()
    .max(5000, "备注不能超过5000个字符"),
});

// 推导试听申请表单类型
export type CreateTrialApplicationValues = z.infer<
  typeof createTrialApplicationSchema
>;
