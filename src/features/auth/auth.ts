import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

import { prisma } from "@/lib/prisma";
import { APIError } from "better-auth/api";
import { userFieldsUpdateSchema } from "@/features/users/schema";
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
    // 禁止用户自主注册
    disableSignUp: true,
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
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          // 查询当前用户状态
          const user = await prisma.user.findUnique({
            where: {
              id: session.userId,
            },
            select: {
              status: true,
            },
          });

          // 用户不存在或者账号已禁用，都不允许创建 Session
          if (user?.status !== "active") {
            throw new APIError("FORBIDDEN", {
              message: "账号已被禁用，无法登录",
            });
          }

          return {
            data: session,
          };
        },
      },
    },
    user: {
      update: {
        before: async (user) => {
          const result = userFieldsUpdateSchema.safeParse({
            name: user.name,
            phone: user.phone,
          });

          if (!result.success) {
            throw new APIError("BAD_REQUEST", {
              message: result.error.issues[0]?.message ?? "用户信息不合法",
            });
          }

          return {
            data: user,
          };
        },
      },
    },
  },
});
