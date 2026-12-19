@[TOC](目录)

# 一、本篇目标

上一节我们了解了身份认证、Session 和 Cookie 的基本概念，也确定了项目的用户数据设计：

**整个项目只保留一张 User 用户主表。**

这一节，我们开始把 Better Auth 集成到现有项目中。

完成本篇后，我们将实现：

1. 安装 Better Auth 及 Prisma 适配器。
2. 配置 Better Auth 所需的密钥和环境变量。
3. 创建认证服务配置文件。
4. 将 Better Auth 与现有 Prisma Client 连接起来。
5. 扩展 User 模型，增加手机号和用户状态字段。
6. 创建 Better Auth 的 API 路由入口。
7. 通过 Prisma Migrate 将认证相关的数据模型创建到 PostgreSQL。

本篇只完成认证服务的基础集成，暂时不开发注册页面和登录页面。下一篇再实现账号密码注册和登录。

# 二、认识 Better Auth

## 1. Better Auth 是什么？

Better Auth 是一个面向 TypeScript 应用的身份认证框架。

如果我们自己实现用户登录，需要处理很多细节：

- 用户注册时如何保存账号？
- 密码应该如何安全存储？
- 用户登录时如何验证密码？
- 登录成功后如何保持登录状态？
- Session 如何创建和过期？
- 用户退出时如何销毁会话？
- 如何防止其他网站伪造认证请求？

这些事情都属于身份认证的基础能力。

Better Auth 将这些通用能力封装起来，我们只需要完成配置，就可以在自己的 Next.js 项目中使用。

它并不替我们开发业务系统，也不负责决定某个用户能不能查看客户、管理角色或分配权限。

这些业务权限仍然由我们自己的系统实现。

## 2. Better Auth 和 Prisma 是什么关系？

先回顾一下前面学过的知识。

Prisma 是 ORM，负责让程序通过 TypeScript 代码访问 PostgreSQL。

Better Auth 是认证框架，负责处理用户身份和登录会话。

两者通过 Prisma Adapter 连接起来。

可以把它们的关系理解为：

```text
用户发起登录请求
       |
       v
   Better Auth
       |
       | 认证逻辑
       |
       v
   Prisma Adapter
       |
       | 数据库访问
       |
       v
   Prisma Client
       |
       v
   PostgreSQL
```

Better Auth 不需要自己再建立一套数据库连接。

它通过我们已经创建好的 Prisma Client，读写用户、账号和会话等数据。

这也是我们前面先学习 Prisma 的原因。

# 三、安装 Better Auth

打开项目终端，确保当前目录是：

```text
english-teaching-platform-nextjs
```

执行：

```bash
pnpm add better-auth @better-auth/prisma-adapter
```

这里安装了两个依赖。

**better-auth**

Better Auth 的核心认证框架。

**@better-auth/prisma-adapter**

Better Auth 与 Prisma 之间的适配器。

为什么需要适配器？

因为 Better Auth 本身并不直接依赖某一种数据库访问方式。它可以通过不同的 Adapter 对接不同的数据访问工具。

我们现在使用 Prisma，所以需要安装 Prisma Adapter。

注意：当前项目使用的是 Prisma 7，Better Auth 官方 Prisma Adapter 文档也采用 Prisma 7 + PostgreSQL 的配置方式。本教程继续沿用项目现有的 Prisma 7，不升级 Prisma 主版本。

安装完成后，可以检查 `package.json`，确认依赖已经加入。

# 四、配置 Better Auth 环境变量

## 1. 什么是认证密钥？

Better Auth 需要一个密钥，用于认证过程中涉及的加密和签名等安全操作。

这个密钥必须足够随机，不能使用简单的字符串，例如：

```text
123456
```

也不要直接使用项目名称、手机号或其他容易被猜到的内容。

我们可以通过 Node.js 生成一个随机密钥。

在项目终端执行：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

执行后会得到一串随机字符串。

请复制生成的结果。

## 2. 修改 .env 文件

打开项目根目录下的 `.env` 文件。

原来已经配置了 PostgreSQL 的 `DATABASE_URL`，这一项不要删除。

在文件末尾增加：

```env
# PostgreSQL 数据库连接
DATABASE_URL="postgresql://postgres:你的数据库密码@localhost:5432/english_teaching_nextjs?schema=public"

# Better Auth 配置
BETTER_AUTH_SECRET="替换成刚刚生成的随机密钥"
BETTER_AUTH_URL="http://localhost:3000"
```

这里有两个新变量。

**BETTER_AUTH_SECRET**

Better Auth 使用的密钥。

**BETTER_AUTH_URL**

当前应用的基础访问地址。

本地开发环境默认使用：

```text
http://localhost:3000
```

后续部署到服务器时，需要将它修改为正式域名，例如：

```text
https://你的正式域名
```

注意：

`.env` 中的密钥和数据库密码都属于敏感信息，不能提交到 GitHub，也不能放在浏览器端代码中。

不要使用 `NEXT_PUBLIC_` 前缀来定义这两个变量。

# 五、创建 Better Auth 配置文件

## 1. 找到项目中的 lib 目录

我们前面已经创建了：

```text
src/
└── lib/
    └── prisma.ts
```

这个文件负责创建 Prisma Client 实例。

现在在同一个目录下创建：

```text
src/lib/auth.ts
```

为什么把 `auth.ts` 放在 `lib` 目录？

因为它和 `prisma.ts` 一样，属于项目的基础服务配置。

后续页面和服务端业务代码需要使用认证能力时，都可以从这里导入。

## 2. 编写 auth.ts

打开 `src/lib/auth.ts`，写入完整代码：

```ts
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
```

这段代码是本篇的核心，我们分开理解。

## 3. 导入 Better Auth

```ts
import { betterAuth } from "better-auth";
```

从 Better Auth 中导入 `betterAuth` 函数。

这个函数负责创建一个认证服务实例。

可以理解为：我们通过调用这个函数，告诉 Better Auth 应该使用什么密钥、连接什么数据库、开启哪些认证能力。

## 4. 导入 Prisma Adapter

```ts
import { prismaAdapter } from "better-auth/adapters/prisma";

import { prisma } from "@/lib/prisma";
```

第一行导入 Prisma 适配器。

第二行导入项目已经创建好的 Prisma Client。

这里要特别注意：

我们没有重新创建 PrismaClient，也没有为 Better Auth 单独配置一套数据库连接。

而是直接复用 `src/lib/prisma.ts` 导出的 `prisma` 实例。

这意味着：

业务代码通过 Prisma 访问数据库，Better Auth 也通过同一个 Prisma Client 访问数据库。

这样可以避免项目中出现多套重复的数据库连接配置。

## 5. 配置数据库适配器

```ts
database: prismaAdapter(prisma, {
  provider: "postgresql",
}),
```

这里告诉 Better Auth：

使用 Prisma 访问数据库，数据库类型是 PostgreSQL。

其中：

- `prisma`：我们现有的 Prisma Client 实例。
- `provider`：数据库类型。

Better Auth 需要保存用户、账号和会话等信息时，就会通过这个适配器完成数据库操作。

## 6. 开启账号密码认证

```ts
emailAndPassword: {
  enabled: true,
},
```

Better Auth 支持多种认证方式。

当前项目先实现最常见的账号密码认证。

这里的 `emailAndPassword` 表示使用邮箱和密码进行注册、登录。

`enabled: true` 表示开启这项能力。

本篇只是开启认证服务的能力，还没有创建前端登录表单。下一篇会通过 Better Auth 提供的客户端方法实现注册和登录。

## 7. 扩展用户模型

```ts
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
```

这部分非常重要。

第16篇我们已经确定，整个项目只保留一张 User 用户主表。

Better Auth 默认的 User 模型包含用户认证所需的基础字段，例如：

- id
- name
- email
- emailVerified
- image
- createdAt
- updatedAt

但是对于英语教学平台来说，这些字段还不够。

我们的业务还需要手机号和用户状态。

因此，通过 `additionalFields` 扩展 User 模型。

**phone**

```ts
phone: {
  type: "string",
  required: false,
},
```

用户手机号。

`type: "string"` 表示字段类型是字符串。

`required: false` 表示不是必填字段。

为什么手机号使用字符串，而不是数字？

因为手机号不是用于计算的数值，可能存在前导零、国际区号等情况。作为联系方式，使用字符串更加合适。

**status**

```ts
status: {
  type: "string",
  required: false,
  defaultValue: "active",
  input: false,
},
```

用户状态。

我们先使用字符串表示状态：

- active：正常启用。
- disabled：已禁用。

`defaultValue: "active"` 表示新用户没有指定状态时，默认使用 active。

`input: false` 是一个非常重要的安全设置。

它表示普通认证接口不能通过请求参数自行提交或修改这个字段。

为什么要这样做？

假设用户注册时可以自行提交：

```json
{
  "email": "user@example.com",
  "password": "12345678",
  "status": "active"
}
```

如果状态字段可以由客户端随意传入，那么后续就可能出现用户自行修改管理状态的问题。

用户状态应该由服务端管理，而不是让普通用户自己决定。

所以这里设置：

```ts
input: false
```

注意，`input: false` 并不意味着服务端永远不能修改这个字段。它限制的是 Better Auth 普通用户输入接口对该字段的写入。后续管理员修改用户状态时，我们会通过自己的服务端业务逻辑完成。

到这里，Better Auth 的基本配置就完成了。

# 六、生成 Better Auth 数据模型

## 1. 为什么还需要创建数据库表？

现在我们已经告诉 Better Auth 使用 Prisma 访问数据库。

但是 PostgreSQL 中还没有 Better Auth 所需的认证数据表。

例如：

- User：用户信息。
- Session：登录会话。
- Account：认证账号。
- Verification：验证信息。

这些模型必须在 Prisma Schema 中定义，才能通过 Prisma Migrate 创建到数据库中。

## 2. 先理解一个重要问题

当前项目的 `prisma/schema.prisma` 已经有两张业务表：

```text
Customer
CustomerFollowUp
```

这两张表已经参与了前面的数据库迁移。

如果直接让 Better Auth CLI 覆盖整个 `schema.prisma`，就有可能丢失之前的业务模型定义。

所以这里不能简单地执行生成命令，然后不检查结果。

我们采用一个更稳妥的方式：

**先让 Better Auth CLI 将认证模型生成到一个临时文件，再把需要的模型合并到现有 Schema 中。**

这样可以保护前面已经完成的业务数据模型。

## 3. 生成临时 Schema

在项目根目录执行：

```bash
pnpm dlx auth@latest generate --adapter prisma --dialect postgresql --output ./prisma/better-auth.generated.prisma --config ./src/lib/auth.ts
```

这条命令包含几个参数：

| 参数 | 作用 |
|---|---|
| generate | 生成认证所需的数据模型 |
| --adapter prisma | 指定使用 Prisma |
| --dialect postgresql | 指定 PostgreSQL |
| --output | 指定生成文件的位置 |
| --config | 指定 Better Auth 配置文件 |

执行完成后，检查：

```text
prisma/
├── schema.prisma
└── better-auth.generated.prisma
```

打开临时文件，找到 Better Auth 生成的 User、Session、Account、Verification 四个模型。

我们需要将这四个模型合并到现有的 `prisma/schema.prisma` 中。

不要把临时文件中的 generator 和 datasource 配置直接覆盖到现有文件。

因为现有项目已经配置好了 Prisma 7 的 Client 输出路径和 PostgreSQL 数据源。

## 4. 修改现有 Prisma Schema

打开：

```text
prisma/schema.prisma
```

保留原来的 generator、datasource、Customer 和 CustomerFollowUp。

将认证模型合并进去。

合并后的结构如下：

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

// 用户模型
model User {
  id            String    @id
  name          String
  email         String    @unique
  emailVerified Boolean   @default(false)
  image         String?

  // 业务字段
  phone         String?
  status        String?   @default("active")

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // 认证关联
  sessions      Session[]
  accounts      Account[]

  @@map("user")
}

// 登录会话模型
model Session {
  id        String   @id
  expiresAt DateTime
  token     String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  ipAddress String?
  userAgent String?

  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("session")
}

// 认证账号模型
model Account {
  id                    String    @id
  accountId             String
  providerId            String
  userId                String

  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  password              String?

  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt

  @@index([userId])
  @@map("account")
}

// 验证信息模型
model Verification {
  id         String   @id
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([identifier])
  @@map("verification")
}

// 客户模型
model Customer {
  id        BigInt   @id @default(autoincrement())
  name      String   @db.VarChar(50)
  phone     String   @db.VarChar(20)
  source    String?  @db.VarChar(50)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  followUps CustomerFollowUp[]

  @@map("customers")
}

// 客户跟进记录模型
model CustomerFollowUp {
  id         BigInt   @id @default(autoincrement())
  customerId BigInt   @map("customer_id")
  content    String   @db.Text
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  customer   Customer @relation(fields: [customerId], references: [id])

  @@map("customer_follow_ups")
}
```

这里有几点需要说明。

第一，User 只有一个。

我们没有再创建第二张业务用户表。

手机号和状态直接扩展到 Better Auth 使用的 User 模型中。

第二，Session、Account、Verification 是辅助模型。

它们分别保存登录会话、认证账号和验证信息，不是第二套用户主表。

第三，User 的主键是 String。

Better Auth 默认使用字符串类型的 ID。我们不需要把它改成之前 Customer 模型使用的 BigInt。

不同业务表可以根据实际需要使用不同的主键类型。

第四，`@@map("user")` 表示将 Prisma 的 User 模型映射到 PostgreSQL 中的 `user` 表。

其他认证模型也采用类似的映射方式。

**特别提醒：上面的代码用于说明合并后的模型结构。实际操作时，应以当前 Better Auth CLI 生成的字段和关系为准，尤其是 Account 等模型的字段。不要删除 CLI 生成的字段，也不要为了和示例完全一致而覆盖生成结果。**

如果生成的模型与示例存在差异，以当前安装版本生成的 Schema 为准。

# 七、检查 Prisma Schema 并生成数据库迁移

现在我们已经将认证模型合并到了现有 Schema。

接下来需要检查模型是否正确。

## 1. 验证 Schema

执行：

```bash
pnpm exec prisma validate
```

如果配置正确，Prisma 会提示 Schema 验证通过。

如果报错，优先检查：

- 模型之间的关系是否完整。
- User 和 Session 的关联字段是否匹配。
- User 和 Account 的关联字段是否匹配。
- 是否重复定义了模型或字段。
- 是否误删了原来的 Customer 和 CustomerFollowUp。

## 2. 创建数据库迁移

验证通过后执行：

```bash
pnpm exec prisma migrate dev --name add_better_auth
```

这条命令会根据当前 Schema 和数据库之间的差异，创建新的迁移。

因为前面已经完成了 Customer 和 CustomerFollowUp 的迁移，所以这一次应该只增加认证相关的表和字段，不应该重新创建原有客户表。

## 3. 生成 Prisma Client

继续执行：

```bash
pnpm exec prisma generate
```

这一步会根据最新的 Prisma Schema 生成客户端代码。

之前的 Prisma Client 只认识 Customer 和 CustomerFollowUp。

现在重新生成后，代码中就可以使用：

```ts
prisma.user
prisma.session
prisma.account
prisma.verification
```

这些模型对应的数据库访问能力。

## 4. 检查迁移状态

执行：

```bash
pnpm exec prisma migrate status
```

确认迁移已经成功应用。

到这里，数据库层面的认证模型就准备好了。

# 八、创建 Better Auth API 路由

## 1. 什么是 API 路由？

前面我们已经了解了 Next.js 的路由机制。

访问一个页面，例如：

```text
http://localhost:3000/customers
```

Next.js 会根据 App Router 的目录结构找到对应页面。

但是注册、登录等操作并不是普通页面访问。

它们需要通过 HTTP 请求与服务端通信。

Better Auth 提供了一套认证 API，我们需要在 Next.js 中为它提供一个请求入口。

## 2. 创建路由文件

在项目中创建以下目录和文件：

```text
src/
└── app/
    └── api/
        └── auth/
            └── [...all]/
                └── route.ts
```

文件路径：

```text
src/app/api/auth/[...all]/route.ts
```

这里的 `[...all]` 是 Next.js 的动态路由语法。

它表示匹配这个目录下面的多个路径。

例如：

```text
/api/auth/sign-up/email
/api/auth/sign-in/email
/api/auth/sign-out
/api/auth/get-session
```

这些请求都可以交给同一个路由入口处理。

## 3. 编写 route.ts

完整代码：

```ts
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export const { POST, GET } = toNextJsHandler(auth);
```

我们逐行理解。

首先：

```ts
import { auth } from "@/lib/auth";
```

导入刚才创建的 Better Auth 实例。

然后：

```ts
import { toNextJsHandler } from "better-auth/next-js";
```

导入 Better Auth 提供的 Next.js 路由适配函数。

最后：

```ts
export const { POST, GET } = toNextJsHandler(auth);
```

这行代码将 Better Auth 转换成 Next.js 能够识别的路由处理函数。

这里导出了两个 HTTP 方法：

- GET：处理读取类请求。
- POST：处理注册、登录等提交请求。

这样，Better Auth 就拥有了自己的 API 请求入口。

注意：我们不需要在这个文件里自己编写密码验证、Session 创建等逻辑。它们由 Better Auth 负责。

# 九、检查项目目录

完成以上操作后，项目中与认证相关的文件应该是：

```text
english-teaching-platform-nextjs/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── better-auth.generated.prisma
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── auth/
│   │   │       └── [...all]/
│   │   │           └── route.ts
│   │   ├── customers/
│   │   └── ...
│   └── lib/
│       ├── prisma.ts
│       └── auth.ts
├── .env
├── package.json
└── prisma7.config.ts
```

其中 `better-auth.generated.prisma` 是生成过程中使用的临时文件。

确认认证模型已经合并到正式的 `schema.prisma`，并且不再需要临时文件后，可以删除它。

不要将临时文件作为第二份正式数据库 Schema 长期维护。

# 十、本篇验证

现在我们需要验证基础配置是否正常。

## 1. 检查 Prisma

执行：

```bash
pnpm exec prisma validate
```

确认 Schema 验证通过。

## 2. 检查数据库迁移

执行：

```bash
pnpm exec prisma migrate status
```

确认迁移状态正常。

## 3. 检查 Prisma Client

执行：

```bash
pnpm exec prisma generate
```

确认客户端能够正常生成。

## 4. 启动 Next.js

执行：

```bash
pnpm dev
```

打开浏览器：

```text
http://localhost:3000
```

确认项目可以正常启动。

如果启动时报错，重点检查：

- `.env` 中是否配置了 BETTER_AUTH_SECRET。
- `.env` 中是否配置了 BETTER_AUTH_URL。
- 数据库是否可以正常连接。
- Better Auth 的 Prisma Adapter 是否安装成功。
- `auth.ts` 中导入的 Prisma 路径是否正确。
- 认证模型是否已经合并到 Prisma Schema。
- Prisma Client 是否重新生成。

本篇完成的是认证服务的基础集成。我们还没有编写注册和登录页面，因此现在不需要看到一个完整的登录界面。

# 本篇小结

这一篇我们完成了 Better Auth 的基础集成。

回顾一下整个过程：

1. 安装 Better Auth 和 Prisma Adapter。
2. 配置认证密钥和应用地址。
3. 创建 `src/lib/auth.ts`。
4. 让 Better Auth 复用现有 Prisma Client。
5. 扩展 User 模型，增加手机号和用户状态。
6. 生成并合并认证所需的数据模型。
7. 通过 Prisma Migrate 创建数据库表。
8. 创建 Next.js 认证 API 路由。

这里最重要的是理解几个组件之间的职责：

| 组件 | 负责什么 |
|---|---|
| Better Auth | 用户认证和登录会话 |
| Prisma Adapter | 连接 Better Auth 和 Prisma |
| Prisma Client | 访问 PostgreSQL |
| PostgreSQL | 保存用户、账号和会话数据 |
| Next.js Route Handler | 接收认证 API 请求 |

同时，我们继续坚持之前确定的用户数据架构：

**只有一张 User 用户主表。**

用户认证信息和业务用户资料统一维护，角色和权限仍然由后续的 RBAC 模型负责。

# 下一篇预告

下一篇我们将实现：

**第18篇：用户注册和登录——实现账号密码认证**

届时将学习：

1. Better Auth 客户端是什么。
2. 如何创建客户端认证实例。
3. 如何编写注册表单。
4. 如何调用注册接口。
5. 如何实现账号密码登录。
6. 如何退出登录。

到那时，我们就可以真正通过浏览器注册一个用户，并将用户信息保存到 PostgreSQL 中。