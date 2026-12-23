import { z } from "zod";
import {
  isPermissionCode,
  type PermissionCode,
} from "@/features/permissions/constants";

import { DATA_SCOPE_RESOURCES } from "@/features/permissions/data-scope-constants";

import type { DataResource } from "@/features/permissions/data-scope-constants";
// 角色列表查询参数
export const roleListParamsSchema = z.object({
  // 当前页码
  page: z.coerce.number().int().min(1).default(1),

  // 每页数量
  pageSize: z.coerce
    .number()
    .pipe(z.union([z.literal(10), z.literal(20), z.literal(50)]))
    .default(10),

  // 搜索关键词
  q: z.string().trim().max(100).default(""),

  // 排序字段
  sort: z.enum(["name", "code", "createdAt"]).default("createdAt"),

  // 排序方向
  order: z.enum(["asc", "desc"]).default("desc"),
});

// 根据 Schema 推导 TypeScript 类型
export type RoleListParams = z.infer<typeof roleListParamsSchema>;

// 编辑角色表单校验
export const updateRoleSchema = z.object({
  // 角色名称
  name: z
    .string()
    .trim()
    .min(2, "角色名称至少需要2个字符")
    .max(50, "角色名称不能超过50个字符"),

  // 角色描述
  description: z.string().trim().max(200, "角色描述不能超过200个字符"),
});

// 根据 Schema 推导编辑角色的数据类型
export type UpdateRoleValues = z.infer<typeof updateRoleSchema>;

// 新增角色表单校验
export const createRoleSchema = updateRoleSchema.extend({
  // 角色编码
  code: z
    .string()
    .trim()
    .min(1, "请输入角色编码")
    .max(50, "角色编码不能超过50个字符")
    .regex(
      /^[a-z][a-z0-9_]*$/,
      "角色编码必须以小写字母开头，只能包含小写字母、数字和下划线",
    ),
});

// 根据 Schema 推导新增角色的数据类型
export type CreateRoleValues = z.infer<typeof createRoleSchema>;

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
export type ViewRoleValues = z.infer<typeof viewRoleSchema>;

// 角色成员列表查询参数
export const roleMemberListParamsSchema = z.object({
  // 当前页码
  page: z.coerce.number().int().min(1).default(1),

  // 每页数量
  pageSize: z.coerce
    .number()
    .pipe(z.union([z.literal(10), z.literal(20), z.literal(50)]))
    .default(10),

  // 搜索关键词
  q: z.string().trim().max(100).default(""),
});

// 根据 Schema 推导 TypeScript 类型
export type RoleMemberListParams = z.infer<typeof roleMemberListParamsSchema>;

// 批量添加角色成员参数
export const addRoleMembersSchema = z.object({
  // 本次要添加的用户 ID，一次最多 200 个
  userIds: z
    .array(z.string().min(1))
    .min(1, "请至少选择一名用户")
    .max(200, "一次最多选择200名用户"),
});

// 根据 Schema 推导参数类型
export type AddRoleMembersValues = z.infer<typeof addRoleMembersSchema>;
// 数据范围配置校验
const dataScopeSchema = z.object({
  resource: z.custom<DataResource>(
    (value) =>
      typeof value === "string" &&
      DATA_SCOPE_RESOURCES.some((item) => item.resource === value),
    "无效的数据资源",
  ),

  scope: z.enum(["SELF", "ALL"]),
});
// 权限编码校验
const permissionCodeSchema = z.custom<PermissionCode>(
  // z.custom 收到的是 unknown，先收窄为字符串再走权限编码判断
  (value) => typeof value === "string" && isPermissionCode(value),
  "无效的权限编码",
);

// 角色权限差异提交参数
export const saveRolePermissionsSchema = z
  .object({
    add: z.array(permissionCodeSchema).max(100),

    remove: z.array(permissionCodeSchema).max(100),

    dataScopes: z
      .array(dataScopeSchema)
      .max(20)
      .default([]),
  })
  .refine(
    (values) => {
      const addSet = new Set(values.add);

      return values.remove.every(
        (code) => !addSet.has(code),
      );
    },
    {
      message: "同一个权限不能同时新增和移除",
    },
  )
  .refine(
    (values) =>
      new Set(
        values.dataScopes.map((item) => item.resource),
      ).size === values.dataScopes.length,
    {
      message: "同一个数据资源不能重复提交",
    },
  );

// 根据 Schema 推导提交类型
export type SaveRolePermissionsValues = z.infer<
  typeof saveRolePermissionsSchema
>;
