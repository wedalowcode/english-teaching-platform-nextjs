import "dotenv/config";

import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";

import { prisma } from "../src/lib/prisma";

// 生产环境禁止执行 Seed
if (process.env.NODE_ENV === "production") {
  throw new Error("禁止在生产环境运行 seed");
}

// 必须通过环境变量提供初始账号和密码
const seedUsers = [
  {
    name: "系统管理员",
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
    phone: "13800000001",
  },
  {
    name: "测试用户",
    email: process.env.SEED_USER_EMAIL,
    password: process.env.SEED_USER_PASSWORD,
    phone: "13800000002",
  },
];

// 检查必要的环境变量
for (const user of seedUsers) {
  if (!user.email || !user.password) {
    throw new Error("缺少 Seed 用户的邮箱或密码环境变量");
  }

  if (user.password.length < 8) {
    throw new Error("Seed 密码长度不能少于 8 位");
  }
}

async function main() {
  for (const item of seedUsers) {
    // 使用 Better Auth 的密码哈希方法
    const hashedPassword = await hashPassword(item.password!);

    // 用户和密码凭证放在同一个事务中
    await prisma.$transaction(async (tx) => {
      // 1. 创建用户；如果已经存在，则保留原用户信息
      const user = await tx.user.upsert({
        where: {
          email: item.email!,
        },

        update: {},

        create: {
          id: randomUUID(),
          name: item.name,
          email: item.email!,
          phone: item.phone,
          status: "active",
          emailVerified: true,
        },
      });

      // 2. 查询是否已经存在 credential 凭证
      const account = await tx.account.findFirst({
        where: {
          userId: user.id,
          providerId: "credential",
        },
      });

      // 3. 只有不存在密码凭证时才创建
      if (!account) {
        await tx.account.create({
          data: {
            id: randomUUID(),
            accountId: user.id,
            providerId: "credential",
            userId: user.id,
            password: hashedPassword,
          },
        });
      }
    });

    console.log(`初始化用户成功：${item.email}`);
  }
}

main()
  .catch((error) => {
    console.error("初始化用户失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });