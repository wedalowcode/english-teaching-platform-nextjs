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

// 新增角色表单校验
export const createRoleSchema = z.object({
  // 角色名称
  name: z
    .string()
    .trim()
    .min(1, "请输入角色名称")
    .max(50, "角色名称不能超过50个字符"),

  // 角色编码
  code: z
    .string()
    .trim()
    .min(1, "请输入角色编码")
    .max(50, "角色编码不能超过50个字符")
    .regex(
      /^[a-z][a-z0-9_]*$/,
      "角色编码必须以小写字母开头，只能包含小写字母、数字和下划线"
    ),

  // 角色描述
  // 不设 default：表单始终会提交该字段，加了 default 会让输入类型变成可选，
  // 与 z.infer 推导出的输出类型不一致，无法直接传给 AppForm
  description: z
    .string()
    .trim()
    .max(200, "角色描述不能超过200个字符"),
});

// 根据 Schema 推导表单数据类型
export type CreateRoleValues = z.infer<
  typeof createRoleSchema
>;

// 角色详情展示
export const viewRoleSchema = z.object({
  // 角色名称
  name: z.string(),

  // 角色编码
  code: z.string(),

  // 角色描述
  description: z.string(),

  // 角色类型
  roleType: z.string(),

  // 创建时间
  createdAt: z.string(),
});

// 根据 Schema 推导详情展示类型
export type ViewRoleValues = z.infer<
  typeof viewRoleSchema
>;