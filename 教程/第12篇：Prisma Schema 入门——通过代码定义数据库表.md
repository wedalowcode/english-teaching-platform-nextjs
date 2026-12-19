@[TOC](目录)

# 一、本篇目标

在前面的教程中，我们已经完成了两件事情：

- 第10篇：认识 PostgreSQL，创建了 `english_teaching_nextjs` 数据库和 `customers` 数据表。
- 第11篇：安装 Prisma，让 Next.js 项目成功连接 PostgreSQL，并通过 Prisma Client 查询到了客户数据。

现在我们已经能够通过程序读取数据库中的数据了。

但是，大家可能会发现一个问题：

在第10篇中，我们通过 SQL 创建数据表；而在第11篇中，我们又在项目中编写了一个 `schema.prisma` 文件。

这个文件究竟有什么作用？

为什么需要在项目中再定义一遍数据表？

这是因为 Prisma 采用了一种不同于直接编写 SQL 的开发方式：**我们先通过代码描述数据模型，再由 Prisma 根据模型生成对应的数据库访问能力。**

本篇我们就来认识 Prisma Schema。

完成本篇后，你将能够：

1. 理解 Prisma Schema 的作用。
2. 理解 `model`、字段和数据类型。
3. 掌握主键、默认值和可空字段的定义方式。
4. 理解 `@map` 和 `@@map` 的作用。
5. 看懂当前项目中的 Customer 模型。
6. 通过 Prisma 命令验证 Schema，并重新生成 Prisma Client。

本篇暂时不增加新的业务数据表，也不执行数据库迁移。我们先把现有模型理解透彻。

---

# 二、什么是 Prisma Schema？

先看一下项目中的文件：

`prisma/schema.prisma`

这是 Prisma 用来描述数据模型的文件。

我们可以把它理解为一份数据结构说明书。

例如，英语教学平台需要管理客户，每个客户包含：

- 客户编号
- 客户姓名
- 联系电话
- 客户来源
- 创建时间

这些信息最终需要保存在 PostgreSQL 的 `customers` 表中。

在传统开发方式中，我们可能直接编写 SQL：

```sql
CREATE TABLE customers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    source VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

而使用 Prisma 时，我们可以通过 Schema 描述同样的数据结构：

```prisma
model Customer {
  id        BigInt   @id @default(autoincrement())
  name      String   @db.VarChar(50)
  phone     String   @db.VarChar(20)
  source    String?  @db.VarChar(50)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  @@map("customers")
}
```

两段代码描述的是同一张客户表。

区别在于：

- SQL 是直接告诉 PostgreSQL 如何创建数据表。
- Prisma Schema 是用 Prisma 自己的语法描述数据模型。
- Prisma Client 根据 Schema 生成 TypeScript 数据访问接口。

可以把整个过程理解为：

```text
Prisma Schema
      │
      ▼
描述数据模型
      │
      ▼
Prisma Client
      │
      ▼
TypeScript 程序
      │
      ▼
PostgreSQL
```

这里需要特别区分三个概念：

| 名称 | 作用 |
|---|---|
| Prisma Schema | 描述数据模型和数据库映射关系 |
| Prisma Client | 根据 Schema 生成的数据库访问客户端 |
| PostgreSQL | 真正保存业务数据的数据库 |

**Schema 描述数据结构，Client 负责在程序中操作数据，PostgreSQL 负责保存数据。**

这也是为什么我们在第11篇中执行了 `prisma generate`：它会根据 Schema 生成 Prisma Client。

---

# 三、认识 Prisma Schema 的基本结构

打开当前项目中的：

`prisma/schema.prisma`

先看完整结构：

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

这段代码主要由三个部分组成：

1. `generator`：告诉 Prisma 如何生成客户端。
2. `datasource`：告诉 Prisma 使用什么类型的数据库。
3. `model`：定义具体的数据模型。

前两部分我们在第11篇已经配置过，这里重点理解第三部分。

## 1. generator：客户端生成配置

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}
```

`generator` 用来定义 Prisma 需要生成什么内容。

这里有两个配置：

**provider**

```prisma
provider = "prisma-client"
```

表示使用 Prisma Client 生成器。

**output**

```prisma
output = "../src/generated/prisma"
```

表示生成的代码存放在哪里。

我们当前项目把生成结果放在：

```text
src/generated/prisma
```

所以第11篇中才会使用下面的导入方式：

```ts
import { PrismaClient } from "@/generated/prisma/client";
```

这里的 `@` 是项目 TypeScript 路径别名，指向 `src` 目录。

## 2. datasource：数据库类型配置

```prisma
datasource db {
  provider = "postgresql"
}
```

这里表示我们使用 PostgreSQL。

注意：当前项目使用 Prisma 7，数据库连接地址已经配置在根目录的 `prisma7.config.ts` 中，而不是写在 `schema.prisma` 的 `datasource` 块中。

因此，不要把旧版 Prisma 教程中的 `url = env("DATABASE_URL")` 原样复制到这里。

## 3. model：定义数据模型

真正定义客户数据结构的是：

```prisma
model Customer {
  // 字段定义
}
```

`model` 可以理解为定义一类业务对象。

例如：

- `Customer`：客户
- `User`：系统用户
- `Role`：角色
- `Student`：学员
- `Teacher`：教师

在关系型数据库中，一个 Prisma Model 通常对应一张数据库表。

这里使用单数形式 `Customer`，是 Prisma 推荐的模型命名方式。

至于数据库中的表名，我们可以通过后面介绍的 `@@map` 指定。

---

# 四、认识字段和数据类型

现在重点看 Customer 模型中的字段：

```prisma
model Customer {
  id        BigInt   @id @default(autoincrement())
  name      String   @db.VarChar(50)
  phone     String   @db.VarChar(20)
  source    String?  @db.VarChar(50)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  @@map("customers")
}
```

一个字段通常包含以下几个部分：

```text
字段名称 + 数据类型 + 属性
```

例如：

```prisma
name String @db.VarChar(50)
```

可以拆分为：

| 内容 | 含义 |
|---|---|
| `name` | 字段名称 |
| `String` | Prisma 数据类型 |
| `@db.VarChar(50)` | PostgreSQL 原生字段类型 |

我们逐个理解。

## 1. String：字符串

```prisma
name String @db.VarChar(50)
```

`String` 表示字符串类型。

例如：

```text
张三
李四
王五
```

这些内容都属于字符串。

后面的：

```prisma
@db.VarChar(50)
```

表示在 PostgreSQL 中使用 `VARCHAR(50)` 保存这个字段。

为什么还需要指定 `@db.VarChar(50)`？

因为 Prisma 的 `String` 是一种通用数据类型，而不同数据库有自己的原生数据类型。

在 PostgreSQL 中，如果不指定原生类型，Prisma 默认会将 `String` 映射为 `text`。

我们当前的客户表已经使用了 `VARCHAR(50)`，所以这里明确指定原生类型，保证 Prisma 模型和现有数据库结构一致。

同理：

```prisma
phone String @db.VarChar(20)
```

表示联系电话最多保存20个字符。

## 2. BigInt：大整数

```prisma
id BigInt @id @default(autoincrement())
```

`BigInt` 表示较大范围的整数。

在 PostgreSQL 中，它对应 `BIGINT`。

为什么客户编号使用 BigInt？

因为客户数量可能随着业务发展不断增长，使用较大范围的整数可以提供更充足的编号空间。

这里我们使用 `BigInt`，是因为第10篇创建数据库时，`id` 字段就使用了 PostgreSQL 的 `BIGINT` 类型。

## 3. DateTime：日期和时间

```prisma
createdAt DateTime
```

`DateTime` 用于表示日期和时间。

例如：

```text
2026-12-18 10:30:00
```

在 PostgreSQL 中，我们可以通过原生类型属性进一步指定实际使用的时间类型。

当前项目使用：

```prisma
@db.Timestamptz(6)
```

对应 PostgreSQL 的 `TIMESTAMPTZ(6)`。

这里的 `Timestamptz` 表示带时区语义的时间戳，`6` 表示小数秒精度。

为什么不直接使用普通字符串保存时间？

因为时间不仅需要展示，还经常需要进行排序、比较、筛选和统计。

使用数据库专门的时间类型，更适合这些操作。

## 4. 常见 Prisma 数据类型

除了上面介绍的几种类型，后续业务开发还会经常用到：

| Prisma 类型 | 含义 | 常见用途 |
|---|---|---|
| `String` | 字符串 | 姓名、手机号、地址 |
| `Int` | 32位整数 | 数量、普通编号 |
| `BigInt` | 64位整数 | 大范围编号 |
| `Float` | 浮点数 | 一般小数计算 |
| `Decimal` | 精确小数 | 金额 |
| `Boolean` | 布尔值 | 是否启用 |
| `DateTime` | 日期时间 | 创建时间、更新时间 |
| `Json` | JSON 数据 | 结构不固定的数据 |

这里不需要一次性记住所有类型。

后面设计具体业务表时，我们再根据字段实际含义选择合适的数据类型。

尤其是金额字段，通常应该优先考虑 `Decimal`，不要简单使用 `Float` 保存需要精确计算的金额。

---

# 五、理解可空字段和必填字段

现在看这两个字段：

```prisma
name   String
source String?
```

它们最大的区别就是 `?`。

在 Prisma Schema 中：

- 没有 `?`：表示字段不能为空。
- 有 `?`：表示字段允许为空。

例如：

```prisma
name String
```

表示客户姓名是必填字段。

而：

```prisma
source String?
```

表示客户来源可以为空。

为什么需要这种区别？

因为实际业务中，并不是所有信息都必须在创建记录时填写。

例如：

一个客户刚刚录入系统，可能还不知道他的来源。

但客户姓名通常必须填写。

因此，字段是否允许为空，需要结合业务规则确定。

## 1. 可空字段和 TypeScript 类型

这个区别也会反映在 Prisma Client 生成的 TypeScript 类型中。

例如：

```prisma
name   String
source String?
```

查询客户数据后：

```ts
const customer = await prisma.customer.findFirst();
```

其中：

- `customer.name` 是字符串类型。
- `customer.source` 可能是字符串，也可能是 `null`。

需要注意：Prisma Schema 中的 `?` 表示数据库字段允许为空，不是说调用程序时可以随意忽略所有字段。

例如，`source` 查询出来没有值时，结果是 `null`，而不是一个空字符串。

这在后续开发表单和数据展示时非常重要。

## 2. 可空字段不等于空字符串

下面两个值并不相同：

```ts
source: null
```

和：

```ts
source: ""
```

`null` 表示没有值。

空字符串表示有一个值，只不过这个值的内容为空。

在设计数据库时，需要根据业务含义决定如何处理。

---

# 六、理解主键和默认值

继续看 `id` 字段：

```prisma
id BigInt @id @default(autoincrement())
```

这一行包含两个重要属性。

## 1. @id：设置主键

```prisma
@id
```

表示将这个字段设置为主键。

主键的作用是唯一标识一条记录。

例如：

| id | name |
|---|---|
| 1 | 张三 |
| 2 | 李四 |
| 3 | 王五 |

每个客户都有一个唯一编号。

这样，即使两个客户姓名相同，我们也可以通过 `id` 准确找到对应的记录。

## 2. @default：设置默认值

```prisma
@default(autoincrement())
```

表示编号由数据库自动生成。

新增客户时，不需要自己提供 `id`。

例如：

```ts
await prisma.customer.create({
  data: {
    name: "王五",
    phone: "13800000003",
    source: "朋友推荐",
  },
});
```

这里没有传入 `id`。

因为 Prisma 会根据模型中的默认值配置，让数据库自动生成编号。

## 3. createdAt 的默认时间

再看：

```prisma
createdAt DateTime @default(now())
```

这里的：

```prisma
@default(now())
```

表示创建记录时，如果没有指定 `createdAt`，就使用当前时间作为默认值。

例如：

```ts
await prisma.customer.create({
  data: {
    name: "王五",
    phone: "13800000003",
  },
});
```

不需要手动传入创建时间。

这样可以减少重复代码，也能保证新增数据时有统一的默认时间规则。

---

# 七、理解 @map 和 @@map：字段名与数据库名称的映射

这是当前项目中非常值得理解的一个设计。

先看这两行：

```prisma
createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

@@map("customers")
```

为什么一个叫 `createdAt`，另一个叫 `created_at`？

为什么模型叫 `Customer`，数据库表却叫 `customers`？

这是因为我们希望在 TypeScript 代码中使用更符合开发习惯的命名方式，同时保留数据库中已有的字段和表名。

## 1. @map：映射字段名称

```prisma
createdAt DateTime @map("created_at")
```

这里的 `@map` 表示：

Prisma 模型中的字段 `createdAt`，对应 PostgreSQL 表中的字段 `created_at`。

可以理解为：

| Prisma 字段 | PostgreSQL 字段 |
|---|---|
| `createdAt` | `created_at` |

为什么要这样设计？

因为在 TypeScript 中，通常使用驼峰命名：

```ts
createdAt
```

而数据库字段经常使用下划线命名：

```sql
created_at
```

通过 `@map`，我们可以让两边保持各自合适的命名习惯。

而且，**@map 不会修改数据库原有字段名称，只负责建立映射关系。**

## 2. @@map：映射数据表名称

再看：

```prisma
model Customer {
  // 字段定义

  @@map("customers")
}
```

这里的 `@@map` 表示：

Prisma 中的 `Customer` 模型，对应 PostgreSQL 中的 `customers` 表。

可以理解为：

| Prisma 模型 | PostgreSQL 数据表 |
|---|---|
| `Customer` | `customers` |

为什么需要这个映射？

因为我们希望在代码中使用单数、首字母大写的模型名称：

```prisma
Customer
```

而数据库表仍然保留复数形式：

```sql
customers
```

这就是 `@@map` 的作用。

## 3. @map 和 @@map 的区别

记住下面这个规则就可以了：

| 属性 | 作用对象 | 示例 |
|---|---|---|
| `@map` | 字段 | `createdAt` → `created_at` |
| `@@map` | 模型对应的数据表 | `Customer` → `customers` |

一个用于字段，一个用于模型。

它们不会因为映射而自动修改数据库中的原始名称。

---

# 八、回到项目：完整理解 Customer 模型

现在我们已经认识了字段、数据类型、主键、默认值和映射关系。

重新看一下项目当前的完整模型。

打开：

`prisma/schema.prisma`

将 `Customer` 模型整理为下面的形式：

```prisma
// Prisma Client 生成配置
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

// 数据库类型
datasource db {
  provider = "postgresql"
}

// 客户模型
model Customer {
  // 客户编号：主键，数据库自动生成
  id BigInt @id @default(autoincrement())

  // 客户姓名：必填，最多50个字符
  name String @db.VarChar(50)

  // 联系电话：必填，最多20个字符
  phone String @db.VarChar(20)

  // 客户来源：允许为空，最多50个字符
  source String? @db.VarChar(50)

  // 创建时间：默认当前时间
  // Prisma 字段 createdAt 映射到数据库字段 created_at
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  // Prisma 模型 Customer 映射到数据库表 customers
  @@map("customers")
}
```

这份代码与当前项目的数据模型保持一致，只是增加了注释，方便理解。

现在我们可以把它和第10篇的 SQL 对照起来：

| PostgreSQL 表结构 | Prisma Schema |
|---|---|
| `customers` | `model Customer` + `@@map("customers")` |
| `id BIGINT` | `id BigInt` |
| `PRIMARY KEY` | `@id` |
| 自动生成编号 | `@default(autoincrement())` |
| `name VARCHAR(50)` | `name String @db.VarChar(50)` |
| `phone VARCHAR(20)` | `phone String @db.VarChar(20)` |
| 允许为空的 `source` | `source String?` |
| `created_at` | `createdAt @map("created_at")` |
| 默认当前时间 | `@default(now())` |

这样就能看出来：

**Prisma Schema 并不是另一套数据库，而是对现有数据库结构进行描述，并生成程序访问数据库所需要的代码。**

---

# 九、运行验证：检查 Schema 是否正确

代码整理完成后，我们需要验证一下。

在项目根目录打开终端。

## 1. 验证 Prisma Schema

执行：

```bash
pnpm exec prisma validate
```

这个命令用于检查 Prisma Schema 的语法和配置是否正确。

如果没有问题，应该看到类似下面的结果：

```text
Prisma schema loaded from prisma/schema.prisma

The schema at prisma/schema.prisma is valid
```

如果出现错误，根据提示检查字段名称、类型和属性配置。

## 2. 重新生成 Prisma Client

继续执行：

```bash
pnpm exec prisma generate
```

Prisma 会读取当前的 `schema.prisma`，重新生成客户端代码。

生成目录仍然是：

```text
src/generated/prisma
```

注意：

`prisma generate` 只负责生成 Prisma Client，不会创建或修改 PostgreSQL 数据表。

这两个操作是不同的：

| 命令 | 作用 |
|---|---|
| `prisma validate` | 检查 Schema 是否正确 |
| `prisma generate` | 根据 Schema 生成 Prisma Client |
| `prisma migrate dev` | 创建并执行数据库迁移 |

本篇只需要执行前两个命令。

数据库迁移我们放到后续教程中专门讲解。

## 3. 再次验证数据库查询

第11篇中，我们创建过数据库连接检查脚本：

`scripts/check-db.ts`

现在重新执行：

```bash
pnpm exec tsx scripts/check-db.ts
```

如果一切正常，应该能看到：

```text
PostgreSQL 数据库连接成功！

当前查询到 1 条客户记录：
```

具体记录数量取决于你在第10篇中的实际操作结果。

这里的关键是：重新生成 Prisma Client 后，原来的数据库查询仍然可以正常执行。

这说明当前 Schema 和项目中的数据库访问代码能够正常配合。

---

# 本篇小结

本篇我们正式认识了 Prisma Schema，并且把项目中已经存在的 `Customer` 模型完整拆解了一遍。

重点掌握了以下内容：

| 知识点 | 作用 |
|---|---|
| `model` | 定义数据模型 |
| `String` | 字符串类型 |
| `Int` / `BigInt` | 整数类型 |
| `DateTime` | 日期时间类型 |
| `?` | 表示字段允许为空 |
| `@id` | 定义主键 |
| `@default` | 设置默认值 |
| `@map` | 映射数据库字段名称 |
| `@@map` | 映射数据库表名称 |
| `@db.VarChar` | 指定 PostgreSQL 原生字段类型 |
| `@db.Timestamptz` | 指定 PostgreSQL 时间戳类型 |

我们还认识了三个重要命令：

```bash
pnpm exec prisma validate
pnpm exec prisma generate
```

它们分别负责 Schema 校验、客户端生成和数据库迁移。

现在，我们已经能够看懂 Prisma 如何描述一张数据表。

不过，真实业务系统并不是只有一张表。

例如：

- 一个客户可能有多条跟进记录。
- 一个用户可能拥有多个角色。
- 一个代理可能对应多个学员。
- 一个教师可能有多条授课记录。

这些数据表之间存在关联关系。

下一篇我们将学习 Prisma 中的数据表关系，理解一对一、一对多和多对多，并结合英语教学平台的实际业务来设计模型。