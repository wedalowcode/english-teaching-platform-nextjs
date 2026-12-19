@[TOC](目录)

前面几篇，我们已经学习了 PostgreSQL、Prisma 和数据模型之间的关系。

- 第10篇：认识 PostgreSQL，知道数据库和数据表是什么。
- 第11篇：安装 Prisma，让 Next.js 项目连接 PostgreSQL。
- 第12篇：学习 Prisma Schema，通过代码定义数据表。
- 第13篇：学习数据表关系，理解一对一、一对多和多对多。

但是到目前为止，我们主要是在代码中定义数据模型。

一个问题随之而来：

**我们在 `schema.prisma` 中定义了一个 Model，数据库就自动拥有对应的数据表了吗？**

并不是。

Prisma Schema 是我们对数据结构的描述，而 PostgreSQL 中真正的数据表需要通过数据库迁移创建。

本篇就来学习 Prisma Migrate。

# 一、本篇目标

完成本篇后，我们将掌握：

1. 理解什么是数据库迁移。
2. 理解 Prisma Schema 和 PostgreSQL 数据表之间的关系。
3. 理解迁移文件的作用。
4. 为现有的 customers 表建立迁移基线。
5. 通过 Prisma Migrate 创建客户跟进记录表。
6. 学会查看数据库迁移状态。

最终，我们会在 PostgreSQL 中拥有两张表：

- `customers`：客户表。
- `customer_follow_ups`：客户跟进记录表。

# 二、什么是数据库迁移？

先看一个实际场景。

假设我们正在开发英语教学平台。

最开始，系统只有客户管理功能，因此数据库中只有一张客户表：

```text
customers
├── id
├── name
├── phone
├── source
└── created_at
```

随着业务发展，我们需要记录客户跟进情况。

于是，数据库需要增加一张表：

```text
customer_follow_ups
├── id
├── customer_id
├── content
└── created_at
```

这时候，我们面临一个问题：

如何让数据库按照新的设计增加这张表？

当然，我们可以直接登录 PostgreSQL，手动执行 SQL：

```sql
CREATE TABLE customer_follow_ups (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

这样确实可以创建表。

但如果以后还要增加字段、修改字段类型、增加索引，甚至调整表之间的关系呢？

每次都手动执行 SQL，就很难管理整个数据库结构的变化。

更麻烦的是，项目开发人员可能不止一个人。

A 开发人员增加了一个字段，B 开发人员的数据库却没有同步；测试环境有一张表，生产环境却没有。

最终就会出现不同环境的数据库结构不一致的问题。

这就是数据库迁移要解决的问题。

## 1. 什么是数据库迁移？

数据库迁移（Database Migration），可以理解为：

**把数据库结构发生的每一次变化记录下来，并按照一定的顺序应用到数据库中。**

例如：

```text
初始状态
    │
    ▼
创建 customers 表
    │
    ▼
增加 customer_follow_ups 表
    │
    ▼
增加客户状态字段
    │
    ▼
增加客户查询索引
```

每一次数据库结构变化，都可以形成一个迁移文件。

这些文件按照顺序保存，构成数据库的迁移历史。

## 2. Prisma Migrate 是什么？

Prisma Migrate 是 Prisma 提供的数据库迁移工具。

它能够根据 `schema.prisma` 中的数据模型变化，生成对应的 SQL 迁移文件，并帮助我们将这些变化应用到 PostgreSQL。

整个过程可以理解为：

```text
schema.prisma
      │
      ▼
Prisma Migrate
      │
      ▼
生成 SQL 迁移文件
      │
      ▼
执行 SQL
      │
      ▼
PostgreSQL 数据库
```

这里要注意两个概念：

- Prisma Schema：描述我们希望数据库具有什么结构。
- Migration：记录数据库结构应该如何从一个状态变化到另一个状态。

Schema 描述最终结构，Migration 记录变化过程。

两者并不是一回事。

# 三、理解 Prisma 迁移文件

先看看项目中未来会出现什么目录。

```text
prisma/
├── schema.prisma
└── migrations/
    ├── migration_lock.toml
    ├── 0_init/
    │   └── migration.sql
    └── 20261218000000_add_customer_follow_ups/
        └── migration.sql
```

其中：

**schema.prisma**

这是我们定义数据模型的文件。

**migrations**

这是迁移历史目录。

**migration_lock.toml**

用于记录迁移所使用的数据库提供程序。

**迁移文件夹**

每一次数据库结构变化，都可以有一个独立的文件夹。

**migration.sql**

真正执行的 SQL 语句。

例如，增加客户跟进记录表时，Prisma 可能生成类似这样的 SQL：

```sql
CREATE TABLE "customer_follow_ups" (
    "id" BIGSERIAL NOT NULL,
    "customer_id" BIGINT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_follow_ups_pkey"
        PRIMARY KEY ("id")
);

ALTER TABLE "customer_follow_ups"
ADD CONSTRAINT "customer_follow_ups_customer_id_fkey"
FOREIGN KEY ("customer_id")
REFERENCES "customers"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
```

注意，这里展示的是用于理解迁移文件的示例 SQL，实际生成内容以你本地 Prisma 7 生成的文件为准。

我们不需要自己编写这些 SQL。

Prisma 会根据 Schema 自动生成迁移文件。

当然，生成的 SQL 也不是不能修改。如果涉及特殊索引、触发器、数据转换等需求，我们可以在迁移文件中补充 SQL。

这也是 Prisma Migrate 的一个重要特点：它不是只能使用 ORM 表达能力的工具，最终执行的仍然是数据库原生 SQL。

# 四、先处理已有的 customers 表

在正式操作之前，需要先了解当前项目的实际情况。

第10篇中，我们已经通过 SQL 手动创建了 `customers` 表。

而当前项目的 `schema.prisma` 中也已经定义了 Customer：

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

这意味着：

数据库中已经有 customers 表，但是 Prisma 还没有这张表的迁移历史。

如果我们直接执行：

```bash
pnpm exec prisma migrate dev --name init
```

Prisma 会生成创建 customers 表的 SQL。

但是数据库中已经存在这张表，再次执行 CREATE TABLE 就可能报错。

难道要删除原来的表，再重新创建吗？

当然不需要。

对于已经存在、而且需要保留数据的数据库，我们可以使用一种叫作 **Baseline（迁移基线）** 的方式。

## 1. 什么是迁移基线？

可以把它理解为：

我们告诉 Prisma：

**当前数据库已经具备某个迁移所描述的结构，这次不需要重新执行，只需要把它记录到迁移历史中。**

例如：

```text
当前 PostgreSQL 数据库
        │
        ▼
已经存在 customers 表
        │
        ▼
生成一份描述 customers 表的迁移文件
        │
        ▼
告诉 Prisma：这份迁移已经执行过
        │
        ▼
建立迁移历史
```

这样既不会重复创建 customers 表，也不会删除原来的客户数据。

## 2. 生成初始迁移文件

在项目根目录执行：

```bash
pnpm exec prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script --output prisma/migrations/0_init/migration.sql
```

解释一下这条命令：

- `migrate diff`：比较两个数据库结构之间的差异。
- `--from-empty`：把空数据库作为起点。
- `--to-schema`：使用当前 Prisma Schema 作为目标结构。
- `--script`：输出 SQL 脚本。
- `--output`：指定生成文件的位置。

这条命令的意思是：

**假设数据库原来什么都没有，根据当前 schema.prisma 生成一份创建所有数据表所需要的 SQL。**

执行完成后，项目中会出现：

```text
prisma/
├── schema.prisma
└── migrations/
    └── 0_init/
        └── migration.sql
```

打开 `migration.sql`，可以看到 Prisma 生成的创建 customers 表的 SQL。

## 3. 建立迁移基线

现在我们需要告诉 Prisma，这个迁移已经在当前数据库中完成。

执行：

```bash
pnpm exec prisma migrate resolve --applied 0_init
```

这里的 `--applied` 表示将指定迁移标记为已经应用。

注意：

这条命令不会重新执行 `migration.sql` 中的建表 SQL。

它主要是在数据库中维护的 `_prisma_migrations` 表里记录这次迁移已经完成。

如果执行成功，我们就建立了第一条迁移历史。

## 4. 查看迁移状态

执行：

```bash
pnpm exec prisma migrate status
```

这个命令可以查看当前项目的迁移状态。

现在我们已经有了初始迁移，并且数据库也记录了这次迁移已经应用。

这就意味着：

Prisma 已经开始接管数据库结构的版本管理。

**特别注意：** Baseline 的前提是数据库现有结构确实与迁移文件描述的结构一致。我们这里是沿用第10篇手动创建的 customers 表，因此需要确认字段类型、主键、默认值等都与 Prisma 生成的 SQL 相匹配。不能仅仅因为表名相同，就直接把迁移标记为已应用。

如果数据库结构不一致，应先检查差异并处理，而不是强行标记。

# 五、增加客户跟进记录模型

现在，我们已经为现有 customers 表建立了迁移基线。

接下来，真正体验一次 Prisma Migrate 的工作过程。

第13篇我们已经学习过客户和跟进记录之间的一对多关系。

一个客户可以拥有多条跟进记录。

因此，我们需要在 `schema.prisma` 中增加 CustomerFollowUp 模型。

## 1. 修改 schema.prisma

打开：

```text
prisma/schema.prisma
```

将内容调整为：

```prisma
model Customer {
  id        BigInt   @id @default(autoincrement())
  name      String   @db.VarChar(50)
  phone     String   @db.VarChar(20)
  source    String?  @db.VarChar(50)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  followUps CustomerFollowUp[]

  @@map("customers")
}

model CustomerFollowUp {
  id         BigInt   @id @default(autoincrement())
  customerId BigInt   @map("customer_id")
  content    String   @db.Text
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  customer Customer @relation(fields: [customerId], references: [id])

  @@map("customer_follow_ups")
}
```

这里新增了一个模型：

```prisma
model CustomerFollowUp {
  id         BigInt   @id @default(autoincrement())
  customerId BigInt   @map("customer_id")
  content    String   @db.Text
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  customer Customer @relation(fields: [customerId], references: [id])

  @@map("customer_follow_ups")
}
```

我们回顾一下几个重要字段：

| Prisma 字段 | 数据库字段 | 含义 |
|---|---|---|
| id | id | 跟进记录主键 |
| customerId | customer_id | 所属客户 ID |
| content | content | 跟进内容 |
| createdAt | created_at | 创建时间 |

其中：

```prisma
customer Customer @relation(fields: [customerId], references: [id])
```

表示跟进记录关联到 Customer 模型。

而：

```prisma
followUps CustomerFollowUp[]
```

表示一个客户可以拥有多条跟进记录。

这部分在第13篇已经详细讲过，本篇不再重复展开。

## 2. 验证 Schema

修改完成后，执行：

```bash
pnpm exec prisma validate
```

如果输出验证成功，说明 Prisma Schema 的结构符合语法要求。

接下来就可以生成数据库迁移了。

# 六、生成并执行数据库迁移

这次和刚才建立基线不同。

因为数据库中还没有 `customer_follow_ups` 表，所以我们需要真正执行创建表的 SQL。

## 1. 创建迁移

执行：

```bash
pnpm exec prisma migrate dev --name add_customer_follow_ups
```

解释一下：

- `migrate dev`：在开发环境创建并应用数据库迁移。
- `--name`：为本次迁移指定一个名称。
- `add_customer_follow_ups`：表示本次迁移增加客户跟进记录表。

执行后，Prisma 会根据当前迁移历史和 Schema 生成新的 SQL 文件，并将尚未应用的迁移执行到开发数据库。

项目目录会变成：

```text
prisma/
├── schema.prisma
└── migrations/
    ├── migration_lock.toml
    ├── 0_init/
    │   └── migration.sql
    └── 20261218000000_add_customer_follow_ups/
        └── migration.sql
```

上面的时间戳只是示意，实际目录名称由 Prisma 自动生成。

## 2. 查看生成的 SQL

打开新生成的：

```text
prisma/migrations/时间戳_add_customer_follow_ups/migration.sql
```

可以看到 Prisma 根据我们定义的模型生成了 SQL。

它主要完成两件事情：

第一，创建客户跟进记录表。

第二，为 `customer_id` 创建外键约束，让每条跟进记录都能关联到客户表中的一条记录。

我们在 Schema 中只写了模型和关系，Prisma 就把它们转换成了 PostgreSQL 能够执行的 SQL。

这就是 ORM 带来的便利。

## 3. Prisma 7 需要单独生成 Client

这里有一个 Prisma 7 的重要变化。

在 Prisma 7 中，`migrate dev` 不再自动执行 Prisma Client 的生成操作。

因此，迁移完成后，我们还需要单独执行：

```bash
pnpm exec prisma generate
```

这一步会根据最新的 Schema 生成 Prisma Client。

因为我们新增了 CustomerFollowUp 模型，生成后的 Client 才能提供对应的数据访问接口。

例如后续可以使用：

```ts
prisma.customerFollowUp.findMany()
```

查询跟进记录。

注意区分：

- `migrate dev`：负责数据库结构迁移。
- `prisma generate`：负责生成 Prisma Client。

它们解决的是两个不同的问题。

# 七、检查数据库是否创建成功

迁移完成后，我们不能只看命令有没有报错，还要到 PostgreSQL 中验证结果。

可以通过数据库管理工具，也可以使用 psql。

## 1. 查看数据库中的表

执行：

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

现在应该能够看到：

```text
customer_follow_ups
customers
```

说明客户跟进记录表已经创建成功。

## 2. 查看客户跟进记录表结构

执行：

```sql
SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'customer_follow_ups'
ORDER BY ordinal_position;
```

可以看到表中的字段：

| 字段 | 类型 | 是否允许为空 |
|---|---|---|
| id | bigint | 否 |
| customer_id | bigint | 否 |
| content | text | 否 |
| created_at | timestamp with time zone | 否 |

## 3. 查看迁移历史

执行：

```bash
pnpm exec prisma migrate status
```

这次应该能够看到两条迁移历史：

```text
0_init
add_customer_follow_ups
```

其中：

- `0_init`：记录原有 customers 表的初始结构。
- `add_customer_follow_ups`：记录新增客户跟进记录表的变化。

至此，我们就完成了从 Prisma Schema 到 PostgreSQL 数据表的完整过程。

# 八、开发环境和生产环境有什么区别？

前面我们使用的是：

```bash
pnpm exec prisma migrate dev
```

但是以后项目部署到腾讯云服务器时，是否也使用这个命令？

不应该。

Prisma 为不同环境提供了不同的迁移命令。

## 1. 开发环境：migrate dev

```bash
pnpm exec prisma migrate dev
```

主要用于开发阶段。

当我们修改 Schema 时，通过这个命令生成并应用迁移。

它会检查迁移历史、检测数据库结构差异，并使用 Shadow Database 辅助判断迁移是否正确。

## 2. 生产环境：migrate deploy

```bash
pnpm exec prisma migrate deploy
```

生产环境应该使用这个命令。

它会读取项目中已经提交的迁移文件，把尚未执行的迁移应用到生产数据库。

例如：

```text
开发电脑
   │
   ▼
修改 schema.prisma
   │
   ▼
生成 migration.sql
   │
   ▼
提交 GitHub
   │
   ▼
生产服务器拉取代码
   │
   ▼
执行 migrate deploy
   │
   ▼
生产数据库更新
```

这里有一个非常重要的原则：

**生产环境不应该临时根据当前 Schema 自动生成迁移，而应该执行经过开发、检查并提交到 GitHub 的迁移文件。**

这样才能保证不同环境执行的是同一套数据库变更。

## 3. 两个命令的区别

| 命令 | 使用环境 | 主要作用 |
|---|---|---|
| migrate dev | 开发环境 | 生成并应用迁移 |
| migrate deploy | 测试、生产环境 | 应用已有迁移 |
| migrate status | 所有环境 | 查看迁移状态 |
| migrate resolve | 特殊迁移管理场景 | 标记迁移已应用或已回滚 |

本篇我们只在开发环境操作。

等到后面部署章节，再完整介绍生产环境如何执行迁移。

# 九、为什么迁移文件必须提交到 GitHub？

再思考一个问题。

假设开发人员 A 在自己的电脑上增加了客户跟进表。

他执行了：

```bash
pnpm exec prisma migrate dev --name add_customer_follow_ups
```

本地数据库已经有了这张表。

但是，如果他只提交 `schema.prisma`，没有提交 `prisma/migrations`，会发生什么？

其他开发人员虽然知道最终应该有什么表，却不知道数据库应该按照什么步骤完成变化。

生产环境也无法直接使用完整的迁移历史。

所以，数据库迁移文件必须和业务代码一起进行版本管理。

本篇完成后，需要提交以下内容：

```text
prisma/
├── schema.prisma
└── migrations/
    ├── migration_lock.toml
    ├── 0_init/
    │   └── migration.sql
    └── 新增客户跟进表的迁移目录/
        └── migration.sql
```

其中 `.env` 文件中的数据库连接密码不能提交到 GitHub。

我们要把 Schema 和 Migration 一起管理。

这样无论换一台电脑，还是部署到另一台服务器，都可以根据迁移历史重建数据库结构。

# 本篇小结

这一篇，我们学习了 Prisma Migrate。

最重要的是理解了几个概念：

**第一，Schema 不等于数据库表。**

`schema.prisma` 只是描述数据模型，真正创建数据库表还需要执行迁移。

**第二，Migration 是数据库结构变化的历史记录。**

每次增加表、字段、索引或者修改关系，都可以形成一份新的迁移文件。

**第三，迁移文件需要纳入 Git 管理。**

不能只提交 Schema，而忽略迁移历史。

**第四，开发环境和生产环境使用不同命令。**

开发时使用：

```bash
pnpm exec prisma migrate dev
```

生产环境使用：

```bash
pnpm exec prisma migrate deploy
```

**第五，Prisma 7 需要单独生成 Prisma Client。**

执行：

```bash
pnpm exec prisma generate
```

数据库结构和程序生成的类型代码，是两个需要分别维护的部分。

经过前面的学习，我们已经完成了：

```text
PostgreSQL
    │
    ▼
Prisma 安装与连接
    │
    ▼
Schema 数据模型
    │
    ▼
数据表关系
    │
    ▼
Prisma Migrate
    │
    ▼
PostgreSQL 真实数据表
```

到这里，数据库基础部分就有了一个完整的闭环。