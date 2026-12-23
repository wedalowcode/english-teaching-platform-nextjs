import "dotenv/config";

import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";

import { prisma } from "../src/lib/prisma";

// 生产环境只预置系统角色，不创建演示账号
const isProduction = process.env.NODE_ENV === "production";

// 系统内置角色
// 用 code 作为幂等键，重复执行只会修正系统标记，不会产生重复角色
const systemRoles = [
  {
    name: "超级管理员",
    code: "super_admin",
    description: "系统内置角色，拥有全部权限",
    isSystem: true,
  },
];

// 必须通过环境变量提供初始账号和密码
// 初始管理员账号
// 任何环境都要创建，否则部署完成后没人能进入后台
const seedAdminAccounts = [
  {
    name: "系统管理员",
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
    phone: "13800000001",
  },
];

// 演示账号，只在本地和测试环境创建
const seedDemoAccounts = [
  {
    name: "测试用户",
    email: process.env.SEED_USER_EMAIL,
    password: process.env.SEED_USER_PASSWORD,
    phone: "13800000002",
  },
];

type SeedAccount =
  | (typeof seedAdminAccounts)[number]
  | (typeof seedDemoAccounts)[number];

// 检查必要的环境变量
// 系统角色不需要账号，所以只在实际创建账号前校验
function assertSeedAccountsConfigured(
  accounts: SeedAccount[]
) {
  for (const user of accounts) {
    if (!user.email || !user.password) {
      throw new Error("缺少 Seed 用户的邮箱或密码环境变量");
    }

    if (user.password.length < 8) {
      throw new Error("Seed 密码长度不能少于 8 位");
    }
  }
}

// 预置系统角色
async function seedSystemRoles() {
  for (const role of systemRoles) {
    await prisma.role.upsert({
      where: {
        code: role.code,
      },

      // 已存在时只修正系统标记，不覆盖后台可能调整过的名称和描述
      update: {
        isSystem: role.isSystem,
      },

      create: role,
    });

    console.log(`初始化角色成功：${role.code}`);
  }
}

// 预置初始账号
async function seedAccounts(accounts: SeedAccount[]) {
  assertSeedAccountsConfigured(accounts);

  for (const item of accounts) {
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

async function bindSuperAdminMembers() {
  const adminEmails = [
    ...(process.env.ADMIN_EMAILS ?? "").split(","),
    ...seedAdminAccounts.map((item) => item.email ?? ""),
  ]
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  const uniqueEmails = [...new Set(adminEmails)];

  if (uniqueEmails.length === 0) {
    throw new Error("没有配置初始超级管理员邮箱");
  }

  const role = await prisma.role.findUnique({
    where: {
      code: "super_admin",
    },
    select: {
      id: true,
    },
  });

  if (!role) {
    throw new Error("super_admin 角色不存在");
  }

  // 检查当前是否已经存在启用的超级管理员
  const activeMemberCount = await prisma.userRole.count({
    where: {
      roleId: role.id,
      user: {
        is: {
          status: "active",
        },
      },
    },
  });

  // 已经存在启用的超级管理员，不再自动绑定
  // 避免每次执行 Seed 都把已撤销的管理员重新加回来
  if (activeMemberCount > 0) {
    console.log("已经存在启用的超级管理员，跳过自动绑定");
    return;
  }

  const users = await prisma.user.findMany({
    where: {
      email: {
        in: uniqueEmails,
      },
      status: "active",
    },
    select: {
      id: true,
      email: true,
    },
  });

  const foundEmails = new Set(
    users.map((user) => user.email.toLowerCase()),
  );

  const missingEmails = uniqueEmails.filter(
    (email) => !foundEmails.has(email),
  );

  if (missingEmails.length > 0) {
    throw new Error(
      `以下管理员账号不存在或未启用：${missingEmails.join(", ")}`,
    );
  }

  await prisma.userRole.createMany({
    data: users.map((user) => ({
      userId: user.id,
      roleId: role.id,
    })),
    skipDuplicates: true,
  });

  console.log(`已绑定 ${users.length} 名超级管理员`);
}

async function main() {
  // 先创建系统角色
  await seedSystemRoles();

  // 创建初始管理员账号
  await seedAccounts(seedAdminAccounts);

  // 把原管理员绑定到超级管理员角色
  await bindSuperAdminMembers();

  // 生产环境跳过演示账号
  if (isProduction) {
    console.log("生产环境跳过演示账号初始化");
    return;
  }

  await seedAccounts(seedDemoAccounts);
}

main()
  .catch((error) => {
    console.error("初始化用户失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });