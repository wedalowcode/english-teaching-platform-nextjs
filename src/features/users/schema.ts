import { z } from "zod";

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