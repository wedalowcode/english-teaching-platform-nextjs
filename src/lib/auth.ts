import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

import { prisma } from "@/lib/prisma";

const secret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL;

if (!secret) {
  throw new Error("请在 .env 文件中配置 BETTER_AUTH_SECRET");
}

if (!baseURL) {
  throw new Error("请在 .env 文件中配置 BETTER_AUTH_URL");
}

export const auth = betterAuth({
  // Better Auth 密钥
  secret,

  // 应用基础访问地址
  baseURL,

  // 数据库适配器
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  // 开启邮箱和密码认证
  emailAndPassword: {
    enabled: true,
  },

  // 扩展用户模型
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
      },

      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
    },
  },
});