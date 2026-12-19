@[TOC](目录)

# 一、本篇目标

在第10篇中，我们已经认识了 PostgreSQL，并创建了英语教学平台使用的数据库：

```text
english_teaching_nextjs
```

同时，我们还手动创建了一张 `customers` 表，并向里面插入了客户数据。

但是，目前这些操作都是在 pgAdmin 中完成的。

我们的 Next.js 项目还不知道数据库在哪里，也无法通过程序读取客户信息。

这一篇，我们就来解决这个问题：

**让 Next.js 项目通过 Prisma 连接 PostgreSQL。**

Prisma 是一个 ORM 工具，可以帮助我们通过 TypeScript 代码操作数据库，而不必在每个业务功能中手动拼接 SQL。

本篇完成后，我们将实现：

1. 在现有 Next.js 项目中安装 Prisma 7。
2. 配置 PostgreSQL 数据库连接。
3. 理解 Prisma Schema 和 Prisma Client。
4. 创建统一的 Prisma Client 实例。
5. 通过 Next.js 项目中的 TypeScript 代码查询 PostgreSQL 中的客户数据。

本篇暂时不开发用户管理、客户管理页面，也不创建正式的业务数据模型。我们先把数据库连接这条链路打通。

---

# 二、先理解什么是 ORM

在开始安装之前，先认识一个概念：ORM。

ORM 是 Object Relational Mapping 的缩写，中文通常叫作对象关系映射。

它解决的是一个问题：

**我们在程序中使用对象和 TypeScript 类型，而数据库使用数据表和字段，怎样让两者方便地对应起来？**

例如，第10篇创建的客户表：

| id | name | phone | source |
|---|---|---|---|
| 1 | 张三 | 13800000001 | 朋友推荐 |
| 2 | 李四 | 13800000002 | 线上推广 |

如果直接使用 SQL 查询：

```sql
SELECT * FROM customers;
```

数据库返回的是查询结果集。

如果在 Next.js 中使用 Prisma，我们可以这样查询：

```ts
const customers = await prisma.customer.findMany();
```

得到的结果可以直接作为 TypeScript 对象使用：

```ts
[
  {
    id: 1n,
    name: "张三",
    phone: "13800000001",
    source: "朋友推荐"
  }
]
```

这里有一个重要区别：

- SQL 需要我们自己编写查询语句。
- Prisma 允许我们通过 TypeScript 对象和方法完成常见的数据操作。

当然，Prisma 并不是数据库。

它不负责真正保存数据，也不能替代 PostgreSQL。

它们之间的关系是：

```text
Next.js 应用
    │
    ▼
Prisma Client
    │
    ▼
PostgreSQL 驱动适配器
    │
    ▼
PostgreSQL 数据库
```

Next.js 调用 Prisma Client，Prisma 通过数据库驱动连接 PostgreSQL，最终由 PostgreSQL 保存和返回数据。

# 三、为什么选择 Prisma？

目前常见的 ORM 工具有很多，例如 Prisma、Drizzle、TypeORM 等。

我们选择 Prisma，主要考虑以下几点：

**第一，数据模型比较直观。**

Prisma 使用自己的 Schema 语法描述数据表结构，字段类型、主键、关联关系都可以清晰地表达出来。

**第二，能够生成 TypeScript 类型。**

根据数据模型生成对应的客户端代码，查询结果也能够获得类型提示。

**第三，支持 PostgreSQL。**

我们选择的数据库是 PostgreSQL，Prisma 对它有完整支持。

**第四，适合逐步学习。**

我们可以先学习如何定义模型，再学习如何新增、查询、修改和删除数据，不必一开始就掌握大量 SQL。

需要说明的是，Prisma 不会让 SQL 消失。

遇到复杂查询、数据库特性或特殊性能需求时，我们仍然可以使用 SQL。它只是帮助我们更方便地完成大部分常规数据库操作。

---

# 四、在现有项目中安装 Prisma

打开我们的项目：

```text
english-teaching-platform-nextjs
```

确认当前目录是项目根目录，也就是能够看到 `package.json` 的位置。

本项目使用 pnpm 管理依赖，因此下面所有命令都使用 pnpm。

## 1. 安装 Prisma CLI

执行：

```bash
pnpm add -D prisma@7 tsx @types/pg
```

这里安装了三个开发依赖。

| 依赖 | 作用 |
|---|---|
| prisma | Prisma 命令行工具 |
| tsx | 直接运行 TypeScript 脚本 |
| @types/pg | PostgreSQL 驱动的 TypeScript 类型定义 |

为什么 `prisma` 安装在开发依赖中？

因为它主要负责开发阶段的命令操作，例如：

- 初始化 Prisma。
- 检查数据模型。
- 生成 Prisma Client。
- 创建数据库迁移。

它不是我们在业务代码中直接使用的客户端。

## 2. 安装 Prisma Client 和 PostgreSQL 驱动

继续执行：

```bash
pnpm add @prisma/client@7 @prisma/adapter-pg pg dotenv
```

这次安装的是运行时依赖。

| 依赖 | 作用 |
|---|---|
| @prisma/client | 在程序中执行数据库查询 |
| @prisma/adapter-pg | 让 Prisma Client 使用 PostgreSQL 驱动 |
| pg | PostgreSQL 的 Node.js 驱动 |
| dotenv | 从 `.env` 文件加载环境变量 |

这里有一个需要特别注意的地方：

**Prisma 7 使用 Driver Adapter 连接数据库。**

过去很多 Prisma 教程会直接这样创建客户端：

```ts
const prisma = new PrismaClient();
```

在我们使用的 Prisma 7 中，需要给 PrismaClient 提供数据库驱动适配器。

后面我们会看到：

```ts
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({
  adapter,
});
```

这就是 Prisma 7 与许多旧版教程不同的地方。

## 3. 配置 package.json

安装完成后，打开项目根目录下的：

`package.json`

在现有配置中增加：

```json
"type": "module"
```

例如，文件开头应当调整为：

```json
{
  "name": "english-teaching-platform",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  }
}
```

注意：

这里展示的是需要修改的配置部分。原来的 dependencies、devDependencies 和 packageManager 都保留，不要用这段代码覆盖整个 package.json。

`"type": "module"` 表示项目使用 ES Module 模块规范。

我们之前已经多次见过：

```ts
import ...
export ...
```

这就是 ES Module 的常见语法。

Prisma 7 使用 ESM 方式组织客户端和配置文件，因此这里需要明确项目的模块类型。

---

# 五、初始化 Prisma 项目

依赖安装完成后，接下来初始化 Prisma。

在项目根目录执行：

```bash
pnpm exec prisma init --datasource-provider postgresql --output ../src/generated/prisma
```

这条命令主要做了三件事：

1. 创建 Prisma Schema 文件。
2. 创建 Prisma 配置文件。
3. 创建 `.env` 环境变量文件。

执行完成后，项目中会增加相关文件：

```text
english-teaching-platform-nextjs/
│
├── prisma/
│   └── schema.prisma
│
├── src/
│   └── generated/
│       └── prisma/
│
├── prisma7.config.ts
│
├── .env
│
└── package.json
```

说明：

- `prisma/schema.prisma`：定义数据库模型。
- `prisma7.config.ts`：配置 Prisma CLI 使用的数据库连接。
- `.env`：保存数据库连接地址等环境变量。
- `src/generated/prisma`：存放生成后的 Prisma Client 代码。

如果你的 Prisma 7 命令生成的是 `prisma.config.ts`，就保留命令生成的文件名，不要再额外创建第二个配置文件。不同的 Prisma 7 小版本可能采用不同的配置文件名称。

这里为什么要把生成目录放在 `src/generated/prisma`？

因为我们的 Next.js 项目使用：

```json
"paths": {
  "@/*": ["./src/*"]
}
```

这意味着 `@/` 可以直接指向 `src/`。

以后导入 Prisma Client 时，就可以使用：

```ts
import { PrismaClient } from "@/generated/prisma/client";
```

路径比较清晰，也符合当前项目的目录约定。

---

# 六、配置 PostgreSQL 数据库连接

现在打开项目根目录下的：

`.env`

我们需要配置 PostgreSQL 的连接地址。

第10篇中，我们创建的数据库名称是：

```text
english_teaching_nextjs
```

假设本机 PostgreSQL 配置如下：

| 配置项 | 示例 |
|---|---|
| 数据库地址 | localhost |
| 端口 | 5432 |
| 用户名 | postgres |
| 密码 | 安装 PostgreSQL 时设置的密码 |
| 数据库名称 | english_teaching_nextjs |

在 `.env` 中配置：

```env
DATABASE_URL="postgresql://postgres:你的数据库密码@localhost:5432/english_teaching_nextjs?schema=public"
```

这里需要把：

```text
你的数据库密码
```

替换成自己安装 PostgreSQL 时设置的密码。

例如：

```env
DATABASE_URL="postgresql://postgres:123456@localhost:5432/english_teaching_nextjs?schema=public"
```

这里只是示例，实际使用时必须填写自己的密码。

## 1. 理解数据库连接地址

我们把连接地址拆开看：

```text
postgresql://postgres:123456@localhost:5432/english_teaching_nextjs?schema=public
```

| 部分 | 含义 |
|---|---|
| postgresql | 数据库类型 |
| postgres | 数据库用户名 |
| 123456 | 数据库密码 |
| localhost | 数据库所在地址 |
| 5432 | PostgreSQL 端口 |
| english_teaching_nextjs | 数据库名称 |
| schema=public | 使用 public Schema |

这里的 `localhost` 表示数据库运行在当前电脑上。

如果以后把数据库部署到其他服务器，就需要把它替换为对应服务器的地址。

## 2. 注意数据库密码中的特殊字符

如果数据库密码包含 `@`、`#`、`$` 等特殊字符，不能直接把它们原样放入连接字符串。

需要进行 URL 编码。

例如：

```text
@
```

需要编码为：

```text
%40
```

否则连接地址可能无法正确解析。

## 3. 环境变量为什么放在 .env？

我们不应该把数据库密码直接写在 TypeScript 代码中。

例如，不要这样写：

```ts
const password = "123456";
```

原因是代码可能提交到 GitHub，其他人就可能看到数据库密码。

`.env` 文件专门用于保存本地运行环境中的配置。

本项目的 `.gitignore` 已经包含：

```gitignore
.env*
```

因此 `.env` 不会被正常提交到 Git 仓库。

记住：

**数据库连接地址属于敏感配置，不要把真实密码提交到 GitHub。**

---

# 七、配置 Prisma Schema

现在打开：

`prisma/schema.prisma`

这个文件是 Prisma 中非常重要的文件。

它负责描述数据库模型。

我们先来看一个最简单的结构：

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

这里有两个部分。

## 1. generator client

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}
```

`generator` 用来配置 Prisma Client 的生成方式。

其中：

```prisma
provider = "prisma-client"
```

表示使用 Prisma 新版客户端生成器。

```prisma
output = "../src/generated/prisma"
```

表示生成的客户端代码放在哪里。

注意，这里的路径是相对于 `prisma/schema.prisma` 所在目录计算的。

我们的 Schema 文件位于：

```text
prisma/schema.prisma
```

因此：

```text
../src/generated/prisma
```

最终对应项目中的：

```text
src/generated/prisma
```

## 2. datasource db

```prisma
datasource db {
  provider = "postgresql"
}
```

这里声明数据源使用 PostgreSQL。

注意，Prisma 7 的数据库连接地址不再写在这里，而是统一放在 Prisma 配置文件中。

这是 Prisma 7 与旧版教程的重要区别。

## 3. 添加 Customer 模型

第10篇中，我们已经创建了 `customers` 表。

现在可以通过 Prisma Schema 描述这张表。

将 `schema.prisma` 完整调整为：

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model Customer {
  id        BigInt   @id @default(autoincrement())
  name      String   @db.VarChar(50)
  phone     String   @db.VarChar(20)
  source    String?  @db.VarChar(50)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  @@map("customers")
}
```

这里我们先不讲所有 Prisma 模型语法，只理解几个与现有数据表对应的地方。

**第一个：model Customer**

```prisma
model Customer {
}
```

表示定义一个名为 `Customer` 的模型。

Prisma 模型名称通常使用单数形式，并采用大驼峰命名。

它对应数据库中的一张数据表。

**第二个：字段定义**

```prisma
name String
phone String
```

表示模型中有两个字符串字段。

它们分别对应数据库中的客户姓名和手机号。

**第三个：字段映射**

```prisma
createdAt DateTime @map("created_at")
```

这里有两个名称：

- `createdAt`：TypeScript 代码中使用的字段名称。
- `created_at`：PostgreSQL 数据表中的实际字段名称。

`@map` 用来建立字段名称之间的映射。

这样我们可以在 TypeScript 中使用驼峰命名，而不需要改变第10篇创建的数据库字段。

**第四个：表映射**

```prisma
@@map("customers")
```

表示当前 `Customer` 模型对应数据库中的 `customers` 表。

模型名称和数据库表名称不需要完全一致。

这对于后续保持项目代码命名规范非常有用。

**第五个：可选字段**

```prisma
source String?
```

字段名称后面的 `?` 表示该字段允许为空。

这与第10篇中没有设置 `NOT NULL` 的 `source` 字段相对应。

这里需要特别注意：

本篇的 `Customer` 模型是为了对应第10篇手动创建的练习表，不代表最终业务系统的客户数据模型已经设计完成。

---

# 八、配置 Prisma 的数据库连接文件

打开项目根目录下的：

`prisma7.config.ts`

将内容调整为：

```ts
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
  },

  datasource: {
    url: env("DATABASE_URL"),
  },
});
```

如果你的文件名是 `prisma.config.ts`，就在原文件中使用同样的内容。

## 1. import "dotenv/config"

```ts
import "dotenv/config";
```

这行代码负责加载 `.env` 文件中的环境变量。

例如：

```env
DATABASE_URL="postgresql://..."
```

加载之后，程序就可以通过：

```ts
process.env.DATABASE_URL
```

读取数据库连接地址。

## 2. defineConfig

```ts
import { defineConfig, env } from "prisma/config";
```

这里导入 Prisma 提供的配置工具。

`defineConfig` 用来定义 Prisma 的配置对象。

`env` 用来读取环境变量。

## 3. schema

```ts
schema: "prisma/schema.prisma",
```

告诉 Prisma，数据模型文件放在哪里。

## 4. migrations

```ts
migrations: {
  path: "prisma/migrations",
},
```

指定数据库迁移文件的保存位置。

我们后面会专门学习 Prisma Migrate。

## 5. datasource

```ts
datasource: {
  url: env("DATABASE_URL"),
},
```

这里读取 `.env` 中的数据库连接地址。

这样 Prisma CLI 就知道应该连接哪个 PostgreSQL 数据库。

到这里，数据库连接的配置已经完成。

---

# 九、生成 Prisma Client

现在执行：

```bash
pnpm exec prisma validate
```

这个命令会检查 Prisma Schema 是否符合语法规则，以及相关配置是否正确。

如果没有报错，继续执行：

```bash
pnpm exec prisma generate
```

Prisma 会根据：

```text
prisma/schema.prisma
```

生成对应的 TypeScript 客户端代码。

生成完成后，查看：

```text
src/
└── generated/
    └── prisma/
        ├── client.ts
        ├── models/
        └── ...
```

实际生成的文件可能比这里展示的更多。

我们不需要手动修改这些生成文件。

以后只要修改了 Prisma Schema，就需要重新生成 Prisma Client。

可以把它理解为：

**Schema 描述数据模型，Prisma Client 根据模型生成程序可以调用的数据库操作接口。**

例如：

```ts
prisma.customer.findMany()
```

之所以能够获得 `customer` 和 `findMany` 的类型提示，就是因为 Prisma 根据模型生成了对应的客户端代码。

---

# 十、创建统一的 Prisma Client 实例

现在已经生成了 Prisma Client。

接下来，我们需要在 Next.js 项目中创建一个统一的入口。

在：

`src/lib`

目录下创建：

`prisma.ts`

完整代码：

```ts
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("请在 .env 文件中配置 DATABASE_URL");
}

const adapter = new PrismaPg({
  connectionString,
});

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

这段代码是本篇的重点，我们逐步理解。

## 1. 导入 PrismaPg

```ts
import { PrismaPg } from "@prisma/adapter-pg";
```

这是 PostgreSQL 的驱动适配器。

它负责让 Prisma Client 通过 PostgreSQL 驱动访问数据库。

## 2. 导入 PrismaClient

```ts
import { PrismaClient } from "@/generated/prisma/client";
```

这里导入的是刚才生成的 Prisma Client。

注意，我们使用的是：

```text
@/generated/prisma/client
```

而不是旧版教程中的：

```ts
import { PrismaClient } from "@prisma/client";
```

因为本篇使用了 Prisma 7 的 `prisma-client` 生成器，并且把生成目录放在了 `src/generated/prisma`。

## 3. 读取数据库连接地址

```ts
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("请在 .env 文件中配置 DATABASE_URL");
}
```

这里读取 `.env` 中的数据库连接地址。

如果没有配置，就直接抛出错误。

这样可以避免数据库连接配置缺失时，程序继续执行并产生难以理解的问题。

## 4. 创建 PostgreSQL 适配器

```ts
const adapter = new PrismaPg({
  connectionString,
});
```

这里把数据库连接地址交给 PrismaPg。

适配器知道如何使用 PostgreSQL 驱动建立连接。

## 5. 创建 PrismaClient

```ts
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });
```

这里出现了一个新的运算符：

```ts
??
```

它叫作空值合并运算符。

可以理解为：

如果左边的值不是 `null` 或 `undefined`，就使用左边的值；否则使用右边的值。

所以这段代码的意思是：

- 如果全局对象中已经存在 PrismaClient，就继续使用它。
- 如果不存在，就创建一个新的 PrismaClient。

为什么要这样处理？

Next.js 在开发模式下支持热更新。

当我们修改代码时，模块可能会重新加载。如果每次重新加载都创建新的 PrismaClient，就可能产生多个数据库连接池。

长期运行可能导致数据库连接数量过多。

因此，我们将开发环境中的 PrismaClient 缓存到 `globalThis` 中，避免重复创建。

## 6. 保存到全局对象

```ts
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

这段代码表示：

如果当前不是生产环境，就把 PrismaClient 保存到全局对象。

这样在开发模式下重新加载模块时，可以继续复用之前创建的实例。

至此，我们已经有了一个统一的 Prisma Client 入口。

以后项目中的服务端代码都应该从这里导入：

```ts
import { prisma } from "@/lib/prisma";
```

不要在每个业务文件中重复创建 PrismaClient。

---

# 十一、动手验证：通过 Prisma 查询 PostgreSQL

前面的配置完成之后，我们还需要真正执行一次数据库查询。

不能仅仅因为 Prisma Client 生成成功，就认为数据库连接已经成功。

现在我们创建一个简单的 TypeScript 脚本，直接查询第10篇创建的客户表。

## 1. 创建 scripts 目录

在项目根目录创建：

```text
scripts/
```

然后创建文件：

```text
scripts/check-db.ts
```

完整代码：

```ts
import { prisma } from "../src/lib/prisma";

async function main() {
  const customers = await prisma.customer.findMany();

  console.log("PostgreSQL 数据库连接成功！");
  console.log(`当前查询到 ${customers.length} 条客户记录：`);

  console.table(
    customers.map((customer) => ({
      ...customer,
      id: customer.id.toString(),
    }))
  );
}

main()
  .catch((error) => {
    console.error("数据库连接或查询失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

## 2. 理解查询代码

重点看这一行：

```ts
const customers = await prisma.customer.findMany();
```

这里包含三个部分：

- `prisma`：我们在 `src/lib/prisma.ts` 中创建的客户端。
- `customer`：根据 `Customer` 模型生成的数据模型操作入口。
- `findMany()`：查询多条记录。

这条语句最终会查询 PostgreSQL 中的：

```text
customers
```

数据表。

注意：

Prisma 使用模型名称生成客户端操作入口。

我们的模型名称是：

```prisma
model Customer
```

所以程序中使用：

```ts
prisma.customer
```

而不是：

```ts
prisma.customers
```

## 3. 为什么这里使用 async 和 await？

数据库查询需要通过网络或本地连接与数据库服务通信。

这个过程不是立即完成的。

因此 Prisma 返回的是一个 Promise。

```ts
await prisma.customer.findMany();
```

`await` 表示等待数据库查询完成，再继续执行后面的代码。

而：

```ts
async function main()
```

表示这个函数内部允许使用 `await`。

这就是 JavaScript 中常见的异步编程方式。

## 4. 为什么把 id 转换为字符串？

我们的数据库主键使用的是：

```prisma
id BigInt
```

因此 Prisma 查询出来的 `id` 是 JavaScript 的 BigInt 类型。

而 `console.table` 展示数据时，直接转换成字符串更加直观：

```ts
id: customer.id.toString()
```

这不会修改数据库中的数据，只是改变控制台展示的格式。

## 5. 执行测试脚本

在项目根目录执行：

```bash
pnpm exec tsx scripts/check-db.ts
```

如果连接正常，就能看到类似结果：

```text
PostgreSQL 数据库连接成功！
当前查询到 1 条客户记录：

┌─────────┬────┬──────┬───────────────┬──────────┐
│ (index) │ id │ name │ phone         │ source   │
├─────────┼────┼──────┼───────────────┼──────────┤
│ 0       │ 1  │ 张三 │ 13800000001   │ 线上推广 │
└─────────┴────┴──────┴───────────────┴──────────┘
```

具体记录数量以你第10篇实际执行的数据为准。

如果这里能够正常查询出客户信息，就说明 Next.js 项目已经通过 Prisma 成功访问 PostgreSQL。

---

# 十二、最终项目结构

完成本篇之后，项目中与数据库相关的目录如下：

```text
english-teaching-platform-nextjs/
│
├── prisma/
│   └── schema.prisma
│
├── src/
│   ├── generated/
│   │   └── prisma/
│   │       ├── client.ts
│   │       └── ...
│   │
│   ├── lib/
│   │   ├── prisma.ts
│   │   └── utils.ts
│   │
│   └── app/
│       └── ...
│
├── scripts/
│   └── check-db.ts
│
├── prisma7.config.ts
├── .env
├── package.json
└── next.config.ts
```

注意：

`src/generated/prisma` 是 Prisma 自动生成的代码，不需要手工创建或修改。

`.env` 也不要提交到 GitHub。

---

# 本篇小结

本篇我们完成了 Next.js 项目与 PostgreSQL 的连接。

重点认识了以下几个概念：

| 概念 | 作用 |
|---|---|
| ORM | 在程序对象与关系型数据库之间建立映射 |
| Prisma CLI | 执行 Prisma 初始化、校验和生成等命令 |
| Prisma Schema | 描述数据库模型 |
| Prisma Client | 根据模型生成的数据库操作接口 |
| Driver Adapter | 负责连接具体的数据库驱动 |
| DATABASE_URL | 保存数据库连接地址 |

我们还创建了两个重要文件：

| 文件 | 作用 |
|---|---|
| `prisma/schema.prisma` | 描述数据库模型 |
| `src/lib/prisma.ts` | 创建并统一导出 Prisma Client |

最后，通过：

```ts
const customers = await prisma.customer.findMany();
```

成功查询了 PostgreSQL 中的客户数据。

现在，我们的项目已经具备了访问数据库的能力。

但是，当前的 `Customer` 模型只是为了对应第10篇手动创建的练习表。

真正的英语教学平台还需要用户、角色、权限、客户、跟进记录、学员和教师等数据模型。

下一篇，我们将进一步学习 Prisma Schema，理解如何通过模型定义字段、主键、数据类型和约束，并逐步建立正式的业务数据结构。
