import { z } from "zod";
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
} from "@/features/auth/constants";
// 姓名校验
export const nameSchema = z
  .string()
  .trim()
  .min(2, "姓名至少需要2个字符")
  .max(30, "姓名不能超过30个字符");

// 手机号校验
// 允许为空，非空时必须符合中国大陆手机号格式
export const phoneSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^1[3-9]\d{9}$/.test(value),
    "请输入正确的手机号码"
  );

// 用户字段更新规则
export const userFieldsUpdateSchema = z.object({
  name: nameSchema.optional(),
  phone: phoneSchema.optional(),
});

// 用户列表查询参数
export const userListParamsSchema = z.object({
  // 当前页码
  page: z.coerce.number().int().min(1).default(1),

  // 每页数量，只允许 10、20、50
  pageSize: z.coerce
    .number()
    .pipe(z.union([z.literal(10), z.literal(20), z.literal(50)]))
    .default(10),

  // 搜索关键词
  q: z.string().trim().max(100).default(""),

  // 账号状态筛选，空字符串表示全部
  status: z
    .enum(["", "active", "disabled"])
    .default(""),

  // 排序字段
  sort: z
    .enum(["createdAt", "name", "email"])
    .default("createdAt"),

  // 排序方向
  order: z.enum(["asc", "desc"]).default("desc"),
});

// 根据 schema 推导 TypeScript 类型
export type UserListParams = z.infer<
  typeof userListParamsSchema
>;

// 用户新增规则
export const createUserSchema = z.object({
  name: nameSchema,

  phone: phoneSchema,

  email: z
  .string()
  .trim()
  .pipe(z.email("请输入正确的邮箱地址"))
  .transform((value) => value.toLowerCase()),

  password: z
    .string()
    .min(
      PASSWORD_MIN_LENGTH,
      `密码至少需要${PASSWORD_MIN_LENGTH}位`
    )
    .max(
      PASSWORD_MAX_LENGTH,
      `密码不能超过${PASSWORD_MAX_LENGTH}位`
    ),
});

// 推导表单类型
export type CreateUserValues = z.infer<
  typeof createUserSchema
>;

// 修改用户资料：服务端只允许修改姓名、手机号和账号状态
export const updateUserSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  status: z.enum(["active", "disabled"]),
});

export type UpdateUserValues = z.infer<
  typeof updateUserSchema
>;

// 编辑表单 Schema
// email 仅用于展示，不参与邮箱格式校验
export const editUserFormSchema = updateUserSchema.extend({
  email: z.string(),
});

export type EditUserFormValues = z.infer<
  typeof editUserFormSchema
>;

// 用户详情展示
export const viewUserSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  status: z.string(),
  createdAt: z.string(),
});

export type ViewUserValues = z.infer<
  typeof viewUserSchema
>;

export const resetUserPasswordSchema = z
  .object({
    password: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `密码至少需要${PASSWORD_MIN_LENGTH}位`
      )
      .max(
        PASSWORD_MAX_LENGTH,
        `密码不能超过${PASSWORD_MAX_LENGTH}位`
      ),

    confirmPassword: z
      .string()
      .min(1, "请确认新密码"),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "两次输入的密码不一致",
      path: ["confirmPassword"],
    }
  );

export type ResetUserPasswordValues = z.infer<
  typeof resetUserPasswordSchema
>;

// 用户账号状态变更
export const changeUserStatusSchema = z.object({
  status: z.enum(["active", "disabled"]),
});

export type ChangeUserStatusValues = z.infer<
  typeof changeUserStatusSchema
>;