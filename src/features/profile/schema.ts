import { z } from "zod";

import {
  nameSchema,
  phoneSchema,
} from "@/features/users/schema";

import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
} from "@/features/auth/constants";

// 个人资料表单规则
export const profileSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
});

export type ProfileFormValues = z.infer<
  typeof profileSchema
>;

// 修改密码表单规则
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "请输入当前密码"),

    newPassword: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `新密码至少需要${PASSWORD_MIN_LENGTH}位`
      )
      .max(
        PASSWORD_MAX_LENGTH,
        `新密码不能超过${PASSWORD_MAX_LENGTH}位`
      ),

    confirmPassword: z
      .string()
      .min(1, "请确认新密码"),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "两次输入的新密码不一致",
      path: ["confirmPassword"],
    }
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "新密码不能与当前密码相同",
      path: ["newPassword"],
    }
  );

export type ChangePasswordFormValues = z.infer<
  typeof changePasswordSchema
>;