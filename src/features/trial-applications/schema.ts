import { z } from "zod";

import {
  TRIAL_APPLICATION_PAGE_SIZES,
  TRIAL_APPLICATION_SORT_FIELDS,
  TRIAL_APPLICATION_STATUS_VALUES,
} from "./constants";
import {
  createTrialApplicationSchema,
} from "@/features/customers/schema";
// 试听申请列表查询参数
export const trialApplicationListParamsSchema = z.object({
  // 当前页码
  page: z.coerce.number().int().min(1).default(1),

  // 每页数量
  pageSize: z.coerce
    .number()
    .pipe(
      z.union([
        z.literal(TRIAL_APPLICATION_PAGE_SIZES[0]),
        z.literal(TRIAL_APPLICATION_PAGE_SIZES[1]),
        z.literal(TRIAL_APPLICATION_PAGE_SIZES[2]),
      ]),
    )
    .default(10),

  // 搜索关键词
  q: z.string().trim().max(100).default(""),

  // 申请状态
  status: z.enum(TRIAL_APPLICATION_STATUS_VALUES).optional(),

  // 排序字段
  sort: z.enum(TRIAL_APPLICATION_SORT_FIELDS).default("createdAt"),

  // 排序方向
  order: z.enum(["asc", "desc"]).default("desc"),
});

// 推导列表查询参数类型
export type TrialApplicationListParams = z.infer<
  typeof trialApplicationListParamsSchema
>;

// 从试听申请列表新增申请的表单校验
export const createTrialApplicationFromListSchema =
  createTrialApplicationSchema.extend({
    // 选择的客户 ID
    customerId: z.string().min(1, "请选择客户"),
  });

// 推导表单类型
export type CreateTrialApplicationFromListValues = z.infer<
  typeof createTrialApplicationFromListSchema
>;

// 创建学生档案
export const createStudentForTrialSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "请输入学生姓名")
    .max(50, "学生姓名不能超过50个字符"),

  grade: z
    .string()
    .trim()
    .min(1, "请输入学生年级")
    .max(50, "学生年级不能超过50个字符"),

  remark: z
    .string()
    .trim()
    .max(5000, "备注不能超过5000个字符"),
});

export type CreateStudentForTrialValues = z.infer<
  typeof createStudentForTrialSchema
>;

// 关联已有学生
export const linkTrialStudentSchema = z.object({
  studentId: z.string().regex(/^\d+$/, "请选择学生"),
});

export type LinkTrialStudentValues = z.infer<
  typeof linkTrialStudentSchema
>;

// 安排试听课程
export const scheduleTrialLessonSchema = z
  .object({
    coachId: z.string().regex(/^\d+$/, "请选择教练"),

    startsAt: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
        "请选择开始时间",
      ),

    endsAt: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
        "请选择结束时间",
      ),

    meetingUrl: z
      .url("请输入正确的腾讯会议链接")
      .refine(
        (value) => /^https?:\/\//i.test(value),
        "会议链接必须以 http:// 或 https:// 开头",
      ),

    remark: z
      .string()
      .trim()
      .max(5000, "课程备注不能超过5000个字符"),
  })
  .refine(
    (values) => values.startsAt < values.endsAt,
    {
      path: ["endsAt"],
      message: "结束时间必须晚于开始时间",
    },
  );

export type ScheduleTrialLessonValues = z.infer<
  typeof scheduleTrialLessonSchema
>;

// 无法安排试听
export const rejectTrialApplicationSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "请填写无法安排的原因")
    .max(500, "原因不能超过500个字符"),
});

export type RejectTrialApplicationValues = z.infer<
  typeof rejectTrialApplicationSchema
>;