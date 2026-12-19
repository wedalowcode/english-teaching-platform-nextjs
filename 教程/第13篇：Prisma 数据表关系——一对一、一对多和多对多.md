@[TOC](目录)

# 一、本篇目标

在第12篇中，我们已经认识了 Prisma Schema，知道如何通过 `model` 定义数据模型。

但实际业务系统中，数据通常不是孤立存在的。

例如英语教学平台：

- 一个客户可能有多条跟进记录。
- 一个用户可能拥有多个角色。
- 一个角色可能分配给多个用户。
- 一个教师可能对应多条授课记录。

这些数据之间存在关联关系。

如果把所有信息都放在一张表中，数据会重复，后续维护也会越来越困难。

因此，关系型数据库提供了关联数据的方式。

本篇我们学习三种常见的数据关系：

1. 一对一（One-to-One）
2. 一对多（One-to-Many）
3. 多对多（Many-to-Many）

最后结合英语教学平台的客户管理场景，在当前项目中建立客户和跟进记录之间的一对多关系。

完成本篇后，我们将能够理解：**一张表如何通过外键关联另一张表，以及 Prisma 如何通过 Schema 描述这种关系。**

---

# 二、为什么数据表之间需要建立关系？

先看一个实际场景。

假设我们要管理英语教学平台中的客户。

客户基本信息如下：

| 客户编号 | 姓名 | 联系电话 |
|---|---|---|
| 1 | 张三 | 13800000001 |
| 2 | 李四 | 13800000002 |

客户在业务过程中可能会产生跟进记录：

| 跟进编号 | 客户编号 | 跟进内容 |
|---|---|---|
| 1 | 1 | 介绍课程情况 |
| 2 | 1 | 客户希望了解收费标准 |
| 3 | 2 | 电话联系，暂时未接通 |

这里出现了一个问题：

第二张表中的客户编号，如何知道对应第一张表中的哪一个客户？

答案就是：通过关联字段建立关系。

例如：

```text
customers
┌────┬──────┬──────────────┐
│ id │ name │ phone        │
├────┼──────┼──────────────┤
│ 1  │ 张三 │ 13800000001  │
│ 2  │ 李四 │ 13800000002  │
└────┴──────┴──────────────┘
          │
          │ id
          │
          ▼
customer_follow_ups
┌────┬───────────┬──────────────────────┐
│ id │ customer_id │ content            │
├────┼───────────┼──────────────────────┤
│ 1  │ 1         │ 介绍课程情况           │
│ 2  │ 1         │ 了解收费标准           │
│ 3  │ 2         │ 电话联系，暂时未接通     │
└────┴───────────┴──────────────────────┘
```

第二张表中的 `customer_id` 保存第一张表的客户编号。

这样就建立了两张表之间的联系。

这里需要认识一个重要概念：

**外键（Foreign Key）**

外键是一个表中的字段，它引用另一张表中的主键或唯一字段，用来建立数据之间的关联。

例如：

```text
customer_follow_ups.customer_id
                  │
                  ▼
customers.id
```

它表示每条跟进记录都关联到某一个客户。

外键不仅能让我们找到关联数据，还能帮助数据库保证数据关系的有效性。

例如，不能随便给一条跟进记录填写一个根本不存在的客户编号。

---

# 三、一对一关系（One-to-One）

先看第一种关系：一对一。

假设系统中有员工信息和员工详细档案。

员工基本信息：

| id | 姓名 |
|---|---|
| 1 | 张三 |
| 2 | 李四 |

员工档案：

| id | employee_id | 个人简介 |
|---|---|---|
| 1 | 1 | 从事英语教学管理 |
| 2 | 2 | 从事课程顾问工作 |

这里的业务关系是：

- 一个员工最多有一份个人档案。
- 一份个人档案只属于一个员工。

这就是一对一关系。

## 1. 如何通过数据库实现？

我们可以创建两张表：

```text
employees
┌────┬──────┐
│ id │ name │
├────┼──────┤
│ 1  │ 张三 │
│ 2  │ 李四 │
└────┴──────┘

employee_profiles
┌────┬────────────┬──────────────────┐
│ id │ employee_id│ bio              │
├────┼────────────┼──────────────────┤
│ 1  │ 1          │ 从事英语教学管理    │
│ 2  │ 2          │ 从事课程顾问工作    │
└────┴────────────┴──────────────────┘
```

这里有一个关键点：

`employee_profiles.employee_id` 不仅是外键，还必须保证唯一。

为什么？

假设没有唯一约束：

| id | employee_id | bio |
|---|---|---|
| 1 | 1 | 从事英语教学管理 |
| 2 | 1 | 负责课程咨询 |

这样，一个员工就对应了两份档案。

关系就变成了一对多。

因此，一对一关系需要在外键字段上增加唯一约束。

## 2. Prisma Schema 如何定义？

对应的 Prisma Schema：

```prisma
model Employee {
  id      BigInt            @id @default(autoincrement())
  name    String            @db.VarChar(50)
  profile EmployeeProfile?
}

model EmployeeProfile {
  id         BigInt   @id @default(autoincrement())
  employeeId BigInt   @unique
  bio        String?

  employee Employee @relation(fields: [employeeId], references: [id])
}
```

这里重点理解几个地方。

**第一个：profile**

```prisma
profile EmployeeProfile?
```

表示一个员工可以关联一份档案，也可以暂时没有档案。

因此使用了 `?`。

**第二个：employeeId**

```prisma
employeeId BigInt @unique
```

它是实际保存到数据库中的外键字段。

`@unique` 表示这个字段不能重复。

**第三个：@relation**

```prisma
employee Employee @relation(fields: [employeeId], references: [id])
```

这段代码告诉 Prisma：

- `fields: [employeeId]`：当前模型使用哪个字段保存关联编号。
- `references: [id]`：关联到 Employee 模型中的哪个字段。

这里关联的是 Employee 的主键 `id`。

注意：

`profile` 和 `employee` 是 Prisma 的关系字段，用来描述模型之间的关联，并不会各自生成一个数据库列。

真正保存外键的是 `employeeId`。

## 3. 一对一关系适合什么场景？

例如：

- 用户和用户扩展资料。
- 员工和员工档案。
- 订单和某些独立的订单扩展信息。

但是，并不是所有数据都需要拆成一对一。

如果一张表的字段数量并不多，业务上也没有独立管理的必要，完全可以直接放在同一张表中。

是否拆表，应该根据业务边界和数据使用方式决定。

---

# 四、一对多关系（One-to-Many）

这是业务系统中最常见的一种关系。

回到我们的英语教学平台。

一个客户可能产生多条跟进记录。

例如：

| 客户 | 跟进记录 |
|---|---|
| 张三 | 介绍课程情况 |
| 张三 | 了解收费标准 |
| 张三 | 预约试听 |
| 李四 | 电话联系未接通 |

这里的关系是：

- 一个客户可以有多条跟进记录。
- 一条跟进记录只能属于一个客户。

这就是一对多关系。

## 1. 外键应该放在哪张表？

这里有一个非常重要的设计原则：

**一对多关系中，外键通常放在“多”的一方。**

为什么？

一个客户可能对应很多条跟进记录。

每条跟进记录只需要保存一个客户编号，就能知道自己属于哪个客户。

因此：

```text
customers
    id
     │
     │ 1
     │
     ▼
customer_follow_ups
    customer_id
       多
```

客户表不需要保存所有跟进记录的编号。

而是由跟进记录表保存所属客户的编号。

## 2. Prisma Schema 如何定义？

在 Prisma 中，需要在两个模型中分别声明关系字段。

先看客户模型：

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
```

这里增加了：

```prisma
followUps CustomerFollowUp[]
```

它表示一个客户可以拥有多条跟进记录。

为什么使用 `[]`？

因为一个客户对应的是多条记录，所以使用数组形式表示。

再看跟进记录模型：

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

这里重点看三行。

**第一行：customerId**

```prisma
customerId BigInt @map("customer_id")
```

这个字段保存客户编号。

它对应 PostgreSQL 中的 `customer_id` 字段。

**第二行：customer**

```prisma
customer Customer @relation(fields: [customerId], references: [id])
```

表示这条跟进记录关联到哪一个客户。

其中：

- `fields: [customerId]`：当前表中保存关联编号的字段。
- `references: [id]`：关联客户表中的主键。

**第三行：followUps**

```prisma
followUps CustomerFollowUp[]
```

这是客户模型中的反向关系字段。

它表示一个客户可以拥有多条跟进记录。

注意，Prisma 中的关系需要在两个模型中建立对应关系。

但真正保存关联编号的，仍然只有跟进记录表中的 `customerId`。

## 3. 理解一对多的完整结构

把两个模型放在一起：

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

可以这样理解：

| 模型 | 字段 | 含义 |
|---|---|---|
| Customer | `followUps` | 一个客户对应多条跟进记录 |
| CustomerFollowUp | `customerId` | 保存所属客户的编号 |
| CustomerFollowUp | `customer` | 表示关联的客户对象 |

这就是 Prisma 中一对多关系的基本写法。

---

# 五、多对多关系（Many-to-Many）

再看一种更复杂的关系。

英语教学平台中有用户和角色。

例如：

| 用户 | 角色 |
|---|---|
| 张三 | 管理员 |
| 张三 | 教务 |
| 李四 | 教师 |
| 王五 | 代理 |
| 王五 | 教师 |

一个用户可以拥有多个角色。

一个角色也可以分配给多个用户。

这就是多对多关系。

## 1. 为什么不能只在用户表中增加 roleId？

假设用户表设计如下：

| id | name | role_id |
|---|---|---|
| 1 | 张三 | 1 |
| 2 | 李四 | 2 |
| 3 | 王五 | 3 |

一个用户只能保存一个 `role_id`。

如果张三既是管理员，又是教务，就无法通过一个字段完整表示。

如果把多个角色编号拼成字符串：

```text
1,2,3
```

后续查询、修改和维护都会变得麻烦。

因此，多对多关系通常需要增加一张中间表。

## 2. 使用中间表建立关系

我们可以设计三张表：

```text
users
┌────┬──────┐
│ id │ name │
├────┼──────┤
│ 1  │ 张三 │
│ 2  │ 李四 │
└────┴──────┘

roles
┌────┬────────┐
│ id │ name   │
├────┼────────┤
│ 1  │ 管理员 │
│ 2  │ 教务   │
│ 3  │ 教师   │
└────┴────────┘

user_roles
┌─────────┬─────────┐
│ user_id │ role_id │
├─────────┼─────────┤
│ 1       │ 1       │
│ 1       │ 2       │
│ 2       │ 3       │
└─────────┴─────────┘
```

中间表 `user_roles` 负责保存用户和角色之间的对应关系。

例如：

```text
user_id = 1
role_id = 1
```

表示张三拥有管理员角色。

再增加一条：

```text
user_id = 1
role_id = 2
```

就表示张三同时拥有教务角色。

这样就可以实现多对多关系。

## 3. Prisma Schema 如何定义？

对于我们的 RBAC 权限系统，我更倾向于使用显式中间模型。

因为用户和角色之间的关联，未来可能需要记录：

- 角色分配时间。
- 操作人。
- 其他业务审计信息。

这些信息都可以放在中间表中。

示例：

```prisma
model Member {
  id    BigInt      @id @default(autoincrement())
  name  String      @db.VarChar(50)

  roles MemberRole[]
}

model Role {
  id      BigInt      @id @default(autoincrement())
  name    String      @db.VarChar(50)

  members MemberRole[]
}

model MemberRole {
  memberId BigInt @map("member_id")
  roleId   BigInt @map("role_id")

  member Member @relation(fields: [memberId], references: [id])
  role   Role   @relation(fields: [roleId], references: [id])

  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  @@id([memberId, roleId])
  @@map("member_roles")
}
```

这里重点理解：

**第一个：Member 和 Role 都通过中间模型关联。**

```prisma
roles MemberRole[]
```

表示一个成员可以对应多条角色关联记录。

```prisma
members MemberRole[]
```

表示一个角色可以被多个成员拥有。

**第二个：MemberRole 保存两个外键。**

```prisma
memberId BigInt
roleId   BigInt
```

分别指向成员表和角色表。

**第三个：联合主键。**

```prisma
@@id([memberId, roleId])
```

表示两个字段组合起来作为主键。

例如：

```text
member_id = 1
role_id = 2
```

这组组合不能重复。

这样可以防止同一个用户被重复分配同一个角色。

这里的 `Member` 和 `Role` 只是用于说明多对多关系的独立示例，不是要求现在就添加到项目中。

等到后续正式设计 RBAC 数据模型时，我们会结合 Better Auth 的认证用户和业务用户关系，确定最终模型，避免把认证框架中的用户表和业务用户表混为一谈。

---

# 六、三种关系如何选择？

现在我们已经认识了三种关系。

可以通过下面的表格快速区分：

| 关系 | 业务含义 | 常见实现方式 |
|---|---|---|
| 一对一 | 一条记录对应另一张表最多一条记录 | 外键 + 唯一约束 |
| 一对多 | 一条记录对应另一张表多条记录 | 在多的一方保存外键 |
| 多对多 | 两边都可以对应多条记录 | 通过中间表关联 |

再用英语教学平台中的业务举例：

| 业务场景 | 关系 |
|---|---|
| 员工和员工档案 | 一对一 |
| 客户和跟进记录 | 一对多 |
| 用户和角色 | 多对多 |
| 角色和权限 | 多对多 |
| 教师和授课记录 | 一对多 |
| 代理和学员 | 一对多 |

这里还有一个值得思考的问题：

为什么用户和角色需要多对多，而客户和跟进记录需要一对多？

因为我们要先分析业务规则：

- 一个客户可以有多次跟进，但每条跟进只属于一个客户。
- 一个用户可以拥有多个角色，一个角色也可以分配给多个用户。

**数据关系不是根据页面长什么样决定的，而是根据真实业务对象之间的关系决定的。**

---

# 七、回到项目：建立客户和跟进记录的一对多关系

前面介绍了三种关系，现在我们把一对多关系真正应用到当前项目。

当前项目中已经存在：

`prisma/schema.prisma`

里面定义了 `Customer` 模型，对应第10篇创建的 `customers` 表。

现在我们准备增加一个客户跟进记录模型。

注意：本篇只修改 Prisma Schema，并生成客户端代码，不执行数据库迁移。真正创建跟进记录表，我们放在下一篇学习。

## 1. 修改 schema.prisma

打开：

`prisma/schema.prisma`

替换为下面的完整代码：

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
  // 客户编号
  id BigInt @id @default(autoincrement())

  // 客户姓名
  name String @db.VarChar(50)

  // 联系电话
  phone String @db.VarChar(20)

  // 客户来源
  source String? @db.VarChar(50)

  // 创建时间
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  // 一个客户可以拥有多条跟进记录
  followUps CustomerFollowUp[]

  @@map("customers")
}

// 客户跟进记录模型
model CustomerFollowUp {
  // 跟进记录编号
  id BigInt @id @default(autoincrement())

  // 所属客户编号
  customerId BigInt @map("customer_id")

  // 跟进内容
  content String @db.Text

  // 创建时间
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  // 关联客户
  customer Customer @relation(fields: [customerId], references: [id])

  @@map("customer_follow_ups")
}
```

这里我们增加了一个模型：

```prisma
model CustomerFollowUp
```

它对应未来数据库中的：

```text
customer_follow_ups
```

并且在 Customer 模型中增加了：

```prisma
followUps CustomerFollowUp[]
```

这样，Prisma 就知道一个客户可以关联多条跟进记录。

## 2. 理解为什么 customerId 必须是 BigInt

当前 Customer 模型中的主键是：

```prisma
id BigInt
```

所以 CustomerFollowUp 中的外键也必须使用兼容的数据类型：

```prisma
customerId BigInt
```

如果主键是 `Int`，外键通常也应该使用 `Int`。

两边的数据类型必须匹配。

这也是设计外键时需要注意的地方。

## 3. 理解关系字段和数据库字段

当前模型中有两个容易混淆的字段：

```prisma
customerId BigInt
customer Customer @relation(fields: [customerId], references: [id])
```

它们不是同一个东西。

`customerId` 是真正保存到数据库中的字段。

`customer` 是 Prisma 用来描述关联关系的字段。

类似地：

```prisma
followUps CustomerFollowUp[]
```

也只是 Prisma 的关系字段，不会在 `customers` 表中增加一个数组列。

这是理解 Prisma 数据关系最重要的一点。

---

# 八、验证 Schema 并生成 Prisma Client

修改完成后，在项目根目录打开终端。

## 1. 验证 Schema

执行：

```bash
pnpm exec prisma validate
```

如果没有错误，说明模型定义和关系语法正确。

## 2. 重新生成 Prisma Client

执行：

```bash
pnpm exec prisma generate
```

Prisma 会根据新的 Schema 生成客户端代码。

## 3. 检查原来的数据库连接

继续执行：

```bash
pnpm exec tsx scripts/check-db.ts
```

原来的客户查询仍然应该可以正常执行。

因为我们只是扩展了 Prisma Schema，还没有真正创建 `customer_follow_ups` 数据表。

因此：

- 查询现有 customers 表仍然可以正常工作。
- 新增的 CustomerFollowUp 模型已经进入 Prisma Client 的生成结构。
- 但在数据库迁移完成之前，不能真正查询或写入尚未创建的跟进记录表。

这正好引出下一篇需要解决的问题。

---

# 九、本篇小结

本篇我们学习了关系型数据库中的三种基本关系：

**一对一：**

一个对象对应另一个对象最多一条记录。

通过外键和唯一约束实现。

**一对多：**

一个对象可以对应多个对象。

通常把外键放在多的一方。

**多对多：**

两个对象都可以对应多个对象。

通常通过中间表保存双方的关联关系。

还掌握了 Prisma 中几个重要语法：

| 语法 | 作用 |
|---|---|
| `Model[]` | 表示关联多条记录 |
| `Model?` | 表示关联对象可以不存在 |
| `@relation` | 定义模型之间的关联 |
| `fields` | 指定当前模型中的外键字段 |
| `references` | 指定关联模型中的目标字段 |
| `@unique` | 保证字段值唯一 |
| `@@id` | 定义联合主键 |

最后，我们在英语教学平台中增加了 `CustomerFollowUp` 模型，建立了客户和跟进记录之间的一对多关系。

现在我们已经知道：

- 数据表如何定义。
- 字段如何设置。
- 主键和外键是什么。
- 不同数据表之间如何建立关联。

但是，当前的修改还只停留在 Prisma Schema 中。

**如何让这些模型真正变成 PostgreSQL 中的数据表？**

下一篇我们就来学习 Prisma Migrate。