@[TOC](目录)

前面几篇，我们已经完成了数据库基础建设。

我们安装了 PostgreSQL，使用 Prisma 定义数据模型，通过 Prisma Migrate 将模型变成了数据库中的真实数据表。

但是，一个完整的业务系统不能只有数据表。

用户打开客户管理页面，需要看到客户列表；点击新增客户，需要把数据保存到数据库；修改客户资料，需要更新原来的记录；删除客户，也需要让数据库中的记录发生变化。

这些操作都需要通过程序访问数据库。

本篇就来学习 Prisma Client。

# 一、本篇目标

完成本篇后，我们将掌握：

1. 理解 Prisma Client 是什么。
2. 理解 Prisma Client 如何根据 Schema 生成数据库操作接口。
3. 使用 `findMany` 查询多条记录。
4. 使用 `findUnique` 查询单条记录。
5. 使用 `create` 新增记录。
6. 使用 `update` 修改记录。
7. 使用 `delete` 删除记录。
8. 在 Next.js 页面中直接查询数据库并展示客户列表。

最终，我们将在现有客户管理页面中，读取 PostgreSQL 的真实数据，而不再使用静态文字占位。

# 二、什么是 Prisma Client？

先回顾一下之前的开发过程。

我们在 `schema.prisma` 中定义了一个 Customer 模型：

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

这个模型告诉 Prisma：

数据库中存在一张 customers 表，表中有客户 ID、姓名、手机号、来源和创建时间等字段。

但是，在 TypeScript 代码中，我们如何使用这个模型？

能不能直接写：

```ts
const customers = await Customer.findMany();
```

不可以。

因为 `Customer` 是 Prisma Schema 中的数据模型名称，不是一个可以直接调用的 JavaScript 类。

我们需要使用 Prisma Client。

## 1. Prisma Client 是什么？

Prisma Client 是 Prisma 根据 Schema 自动生成的数据库访问工具。

它会根据我们定义的数据模型，生成对应的查询方法和 TypeScript 类型。

可以理解为：

```text
schema.prisma
      │
      ▼
prisma generate
      │
      ▼
生成 Prisma Client
      │
      ▼
TypeScript 程序调用查询方法
      │
      ▼
Prisma 转换为 SQL
      │
      ▼
PostgreSQL 执行 SQL
      │
      ▼
返回查询结果
```

例如，我们定义了：

```prisma
model Customer {
  id    BigInt @id @default(autoincrement())
  name  String
  phone String
}
```

Prisma 就会生成一个对应的客户访问入口：

```ts
prisma.customer
```

通过它可以执行：

```ts
prisma.customer.findMany()
prisma.customer.findUnique()
prisma.customer.create()
prisma.customer.update()
prisma.customer.delete()
```

注意这里的名称变化：

- Schema 中的模型名称是 `Customer`。
- Prisma Client 中的访问属性是 `customer`。

通常模型名称采用首字母大写的单数形式，而 Client 中的访问属性采用首字母小写的形式。

## 2. 为什么说 Prisma Client 是类型安全的？

我们使用 TypeScript 编写代码时，编辑器可以根据 Prisma Schema 知道数据库有哪些字段。

例如：

```ts
await prisma.customer.create({
  data: {
    name: "张三",
    phone: "13800000001",
    source: "朋友推荐",
  },
});
```

编辑器能够知道：

- `name` 是客户姓名。
- `phone` 是手机号。
- `source` 是客户来源。
- `id` 不需要手动填写，因为数据库会自动生成。
- `createdAt` 不需要手动填写，因为 Schema 中已经定义了默认值。

如果我们写了一个不存在的字段，TypeScript 就可以帮助我们发现问题。

例如：

```ts
await prisma.customer.create({
  data: {
    name: "张三",
    phone: "13800000001",
    address: "呼和浩特",
  },
});
```

当前 Customer 模型并没有 `address` 字段，因此这段代码会产生类型错误。

这就是 Prisma Client 的价值之一：

**我们不必在每次操作数据库时手动记忆字段结构，代码可以直接根据 Schema 获得类型约束。**

# 三、认识项目中的 Prisma Client 实例

在之前的教程中，我们已经创建了：

```text
src/lib/prisma.ts
```

打开这个文件：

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

这段代码在第11篇已经创建过，现在我们重点理解它和 Prisma Client 的关系。

## 1. 创建 Prisma Client

先看这两行：

```ts
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
```

第一行导入 PostgreSQL 的数据库驱动适配器。

第二行导入通过 `prisma generate` 生成的 Prisma Client。

这里需要特别注意：

我们没有从 `@prisma/client` 直接导入 PrismaClient，而是从项目配置的生成目录中导入。

因为当前 Schema 中设置了：

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}
```

所以生成的客户端代码位于：

```text
src/generated/prisma/
```

## 2. 配置 PostgreSQL 连接

```ts
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("请在 .env 文件中配置 DATABASE_URL");
}
```

数据库连接地址从环境变量中读取。

我们不应该把数据库密码直接写在业务代码中。

接下来：

```ts
const adapter = new PrismaPg({
  connectionString,
});
```

这里创建 PostgreSQL 驱动适配器。

Prisma 7 使用 Driver Adapter 连接数据库，因此创建 PrismaClient 时需要传入 adapter。

```ts
new PrismaClient({
  adapter,
});
```

这样 Prisma Client 就具备了访问 PostgreSQL 的能力。

## 3. 为什么要复用 Prisma Client？

再看：

```ts
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};
```

这里定义了一个全局对象，用于在开发环境保存 Prisma Client 实例。

接下来：

```ts
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });
```

它使用了 JavaScript 的空值合并运算符 `??`。

意思是：

如果全局对象中已经存在 Prisma Client，就复用它；如果不存在，就创建一个新的。

最后：

```ts
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

在非生产环境中，把创建好的实例保存到全局对象。

为什么需要这样做？

Next.js 开发过程中，代码可能因为热更新而多次重新加载。如果每次重新加载都创建一个新的 PrismaClient，就可能产生多个数据库连接池。

长期下来，可能造成数据库连接过多的问题。

所以，我们在项目中统一从 `src/lib/prisma.ts` 导出一个 Prisma Client 实例。

后续业务代码只需要导入它，不要每个文件都重新创建 PrismaClient。

# 四、使用 findMany 查询客户列表

理解了 Prisma Client 实例，接下来就可以真正查询数据库了。

在第11篇，我们创建过一个测试脚本：

```text
scripts/check-db.ts
```

里面已经使用了：

```ts
const customers = await prisma.customer.findMany();
```

这就是 Prisma Client 最常用的查询方法之一。

## 1. findMany 是什么？

`findMany` 的意思是查询多条记录。

例如：

```ts
const customers = await prisma.customer.findMany();
```

对应的 SQL 可以理解为：

```sql
SELECT *
FROM customers;
```

Prisma 帮助我们把 TypeScript 查询转换成 SQL，不需要手动拼接 SQL 语句。

## 2. 查询结果是什么？

假设数据库中有两条客户记录：

| id | name | phone | source |
|---|---|---|---|
| 1 | 张三 | 13800000001 | 朋友推荐 |
| 2 | 李四 | 13800000002 | 线上推广 |

执行：

```ts
const customers = await prisma.customer.findMany();
```

返回的就是一个数组：

```ts
[
  {
    id: 1n,
    name: "张三",
    phone: "13800000001",
    source: "朋友推荐",
    createdAt: new Date()
  },
  {
    id: 2n,
    name: "李四",
    phone: "13800000002",
    source: "线上推广",
    createdAt: new Date()
  }
]
```

这里的 `1n` 和 `2n` 表示 JavaScript 的 BigInt 类型。

因为我们的数据库主键定义为 BigInt，所以 Prisma 返回的 ID 也是 BigInt。

后面我们会专门说明 BigInt 的注意事项。

## 3. 查询指定字段

有时候，我们并不需要读取整条记录。

例如客户列表只需要显示 ID、姓名和手机号。

可以使用 `select`：

```ts
const customers = await prisma.customer.findMany({
  select: {
    id: true,
    name: true,
    phone: true,
  },
});
```

这样只会返回指定字段。

## 4. 按照创建时间排序

客户列表通常需要按照创建时间倒序排列，最新创建的客户显示在前面。

可以使用 `orderBy`：

```ts
const customers = await prisma.customer.findMany({
  orderBy: {
    createdAt: "desc",
  },
});
```

这里：

- `asc` 表示升序。
- `desc` 表示降序。

如果按照创建时间升序，就是从早到晚；降序则是从晚到早。

## 5. 查询符合条件的客户

例如，我们想查询客户姓名中包含“张”的记录：

```ts
const customers = await prisma.customer.findMany({
  where: {
    name: {
      contains: "张",
    },
  },
});
```

这里的 `where` 用于设置查询条件。

如果只需要查询来源为“朋友推荐”的客户：

```ts
const customers = await prisma.customer.findMany({
  where: {
    source: "朋友推荐",
  },
});
```

还可以组合使用：

```ts
const customers = await prisma.customer.findMany({
  where: {
    name: {
      contains: "张",
    },
    source: "朋友推荐",
  },
  orderBy: {
    createdAt: "desc",
  },
});
```

表示同时满足姓名包含“张”和来源为“朋友推荐”的条件。

这一部分先掌握基本用法即可，后面实现客户列表搜索和分页时，还会继续使用这些查询条件。

# 五、使用 findUnique 查询单条客户记录

如果我们已经知道客户 ID，想查询某一个客户，可以使用：

```ts
const customer = await prisma.customer.findUnique({
  where: {
    id: BigInt(1),
  },
});
```

这里使用 `findUnique`。

它和 `findMany` 有什么区别？

| 方法 | 作用 | 返回结果 |
|---|---|---|
| findMany | 查询多条记录 | 数组 |
| findUnique | 根据唯一字段查询一条记录 | 对象或 null |

为什么 `findUnique` 可以根据 ID 查询？

因为我们的 Schema 中定义了：

```prisma
id BigInt @id @default(autoincrement())
```

`@id` 表示主键。

主键具有唯一性，因此可以用它定位一条记录。

## 1. 查询不到记录怎么办？

假设数据库中不存在 ID 为 100 的客户：

```ts
const customer = await prisma.customer.findUnique({
  where: {
    id: BigInt(100),
  },
});
```

这时候返回的不是错误，而是：

```ts
null
```

因此，业务代码需要考虑查询不到记录的情况：

```ts
if (!customer) {
  console.log("没有找到这条客户记录");
} else {
  console.log(customer.name);
}
```

这一点非常重要。

数据库查询不一定总能找到数据，程序需要处理这种情况。

# 六、使用 create 新增客户

查询掌握了，接下来学习如何向数据库插入数据。

例如，我们需要新增一个客户：

```ts
const customer = await prisma.customer.create({
  data: {
    name: "王五",
    phone: "13800000003",
    source: "线上推广",
  },
});
```

这里使用 `create` 方法。

其中：

- `data` 表示准备写入数据库的数据。
- `name` 是客户姓名。
- `phone` 是客户手机号。
- `source` 是客户来源。

我们没有传入 `id` 和 `createdAt`。

为什么？

因为在 Schema 中已经定义了默认值：

```prisma
id BigInt @id @default(autoincrement())

createdAt DateTime @default(now())
```

所以数据库可以自动生成主键和创建时间。

执行成功后，Prisma 会返回新创建的客户记录。

例如：

```ts
{
  id: 3n,
  name: "王五",
  phone: "13800000003",
  source: "线上推广",
  createdAt: new Date()
}
```

这意味着新增操作不仅完成了数据库写入，也把新记录返回给了程序。

# 七、使用 update 修改客户

假设客户的来源信息发生了变化。

我们需要将王五的来源从“线上推广”修改为“朋友推荐”。

可以使用 `update`：

```ts
const customer = await prisma.customer.update({
  where: {
    id: BigInt(3),
  },
  data: {
    source: "朋友推荐",
  },
});
```

这里有两个重要参数：

**where：确定修改哪条记录。**

```ts
where: {
  id: BigInt(3),
}
```

表示修改 ID 为 3 的客户。

**data：确定修改哪些字段。**

```ts
data: {
  source: "朋友推荐",
}
```

表示只修改客户来源。

注意，其他字段不会因为这次更新而被清空。

例如原来的姓名和手机号仍然保持不变。

`update` 要求能够定位到一条记录。如果指定的客户不存在，就会产生异常。

所以在真正的业务开发中，需要根据场景处理记录不存在的情况。

# 八、使用 delete 删除客户

如果我们需要删除 ID 为 3 的客户，可以使用：

```ts
const customer = await prisma.customer.delete({
  where: {
    id: BigInt(3),
  },
});
```

这里：

- `where` 用于定位需要删除的记录。
- `delete` 删除指定记录。
- 执行成功后会返回被删除的记录。

需要注意，删除操作会真正修改数据库。

因此，实际业务页面中通常还需要增加确认操作，避免误删。

另外，本项目后续会建立客户和跟进记录之间的关联关系。如果客户已经存在跟进记录，删除时还需要考虑外键约束，不应该简单地认为删除客户就可以自动删除所有关联数据。

# 九、通过完整脚本体验 CRUD

前面分别学习了查询、新增、修改和删除。

现在把这些操作放在一个完整的 TypeScript 脚本中，实际运行一次。

这样可以先在不涉及页面交互的情况下，理解 Prisma Client 的基本使用方式。

## 1. 创建脚本文件

在项目根目录下的 `scripts` 文件夹中，新建：

```text
scripts/prisma-crud.ts
```

完整代码如下：

```ts
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("========== 1. 查询客户列表 ==========");

  const customers = await prisma.customer.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  console.log(`当前共有 ${customers.length} 条客户记录：`);

  console.table(
    customers.map((customer) => ({
      ...customer,
      id: customer.id.toString(),
    }))
  );

  console.log("========== 2. 新增客户 ==========");

  const newCustomer = await prisma.customer.create({
    data: {
      name: "Prisma 测试客户",
      phone: `139${Date.now()}`,
      source: "教程测试",
    },
  });

  console.log("新增成功：");
  console.log({
    ...newCustomer,
    id: newCustomer.id.toString(),
  });

  console.log("========== 3. 根据 ID 查询客户 ==========");

  const customer = await prisma.customer.findUnique({
    where: {
      id: newCustomer.id,
    },
  });

  console.log("查询结果：");
  console.log(
    customer
      ? {
          ...customer,
          id: customer.id.toString(),
        }
      : "没有找到客户"
  );

  console.log("========== 4. 修改客户 ==========");

  const updatedCustomer = await prisma.customer.update({
    where: {
      id: newCustomer.id,
    },
    data: {
      source: "教程测试-已修改",
    },
  });

  console.log("修改成功：");
  console.log({
    ...updatedCustomer,
    id: updatedCustomer.id.toString(),
  });

  console.log("========== 5. 删除客户 ==========");

  const deletedCustomer = await prisma.customer.delete({
    where: {
      id: newCustomer.id,
    },
  });

  console.log("删除成功：");
  console.log({
    id: deletedCustomer.id.toString(),
    name: deletedCustomer.name,
  });
}

main()
  .catch((error) => {
    console.error("数据库操作失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

## 2. 运行脚本

在项目根目录执行：

```bash
pnpm exec tsx scripts/prisma-crud.ts
```

脚本会依次执行：

```text
1. 查询现有客户
2. 新增一条测试客户
3. 根据新客户 ID 查询记录
4. 修改客户来源
5. 删除刚才新增的测试客户
```

注意，这个脚本会删除自己刚刚创建的测试记录，不会删除原有客户数据。

如果数据库中没有 customers 表，或者数据库连接配置错误，程序会输出相应错误。

## 3. 理解为什么使用 try/catch 和 finally？

看最后几行：

```ts
main()
  .catch((error) => {
    console.error("数据库操作失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

这里涉及两个重要概念。

**catch：处理异常。**

如果数据库连接失败、查询失败或者新增失败，程序会进入 catch，输出错误信息。

**finally：无论成功还是失败，都会执行。**

这里我们调用：

```ts
await prisma.$disconnect();
```

关闭 Prisma Client 使用的数据库连接。

在这种独立运行的脚本中，程序执行完毕后应该主动释放连接。

而在 Next.js 长期运行的应用中，我们使用之前创建的共享 Prisma Client 实例，不需要在每次页面查询结束后都主动断开数据库连接。

# 十、在 Next.js 页面中查询真实客户数据

前面我们使用脚本完成了 CRUD。

但真正的业务系统需要把数据库中的数据展示在页面上。

现在回到项目中的客户管理页面。

当前文件：

```text
src/app/customers/page.tsx
```

原来的页面是一个静态占位页面：

```tsx
export default function CustomersPage() {
  return (
    <PageContainer>
      <PageHeader
        title="客户管理"
        description="管理客户资料和业务跟进记录"
      />

      <Card>
        <CardContent>
          <p>客户数据将在后续教程中接入数据库。</p>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
```

接下来，我们把它改造成一个真正从 PostgreSQL 查询客户的页面。

## 1. 理解 Next.js 服务端组件

在 Next.js App Router 中，组件默认是 Server Component，也就是服务端组件。

服务端组件可以在服务器上执行代码，也可以在组件中直接请求数据库。

这意味着：

我们不需要先创建一个浏览器端的请求，再通过 API 接口获取客户数据。

在当前这个简单的场景中，可以直接在页面组件中调用 Prisma Client。

整个过程是：

```text
浏览器访问 /customers
        │
        ▼
Next.js 服务端执行 page.tsx
        │
        ▼
调用 Prisma Client
        │
        ▼
查询 PostgreSQL
        │
        ▼
得到客户记录
        │
        ▼
生成页面 HTML
        │
        ▼
浏览器显示客户列表
```

这里要特别注意：

数据库连接和 Prisma Client 都留在服务器端，不能把它们导入客户端组件中。

## 2. 修改客户管理页面

打开：

```text
src/app/admin/customers/page.tsx
```

替换为以下完整代码：

```tsx
import PageHeader from "@/components/common/PageHeader";
import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import { prisma } from "@/lib/prisma";

export default async function CustomersPage() {
  const customers = await prisma.customer.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <PageContainer>
      <PageHeader
        title="客户管理"
        description="管理客户资料和业务跟进记录"
        action={
          <Button>
            新增客户
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>客户列表</CardTitle>

          <CardDescription>
            当前共有 {customers.length} 位客户。
          </CardDescription>
        </CardHeader>

        <CardContent>
          {customers.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              暂无客户数据
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="px-4 py-3 font-medium">客户 ID</th>
                    <th className="px-4 py-3 font-medium">姓名</th>
                    <th className="px-4 py-3 font-medium">手机号</th>
                    <th className="px-4 py-3 font-medium">客户来源</th>
                    <th className="px-4 py-3 font-medium">创建时间</th>
                  </tr>
                </thead>

                <tbody>
                  {customers.map((customer) => (
                    <tr
                      key={customer.id.toString()}
                      className="border-b last:border-0"
                    >
                      <td className="px-4 py-3">
                        {customer.id.toString()}
                      </td>

                      <td className="px-4 py-3">
                        {customer.name}
                      </td>

                      <td className="px-4 py-3">
                        {customer.phone}
                      </td>

                      <td className="px-4 py-3">
                        {customer.source || "-"}
                      </td>

                      <td className="px-4 py-3">
                        {customer.createdAt.toLocaleString("zh-CN", {
                          timeZone: "Asia/Shanghai",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
```

## 3. 逐步理解这段代码

首先看函数定义：

```tsx
export default async function CustomersPage() {
```

这里有两个值得注意的地方。

第一，函数前面增加了 `async`。

因为我们需要从数据库读取数据，而数据库查询是异步操作。

第二，函数内部可以使用 `await`。

例如：

```tsx
const customers = await prisma.customer.findMany({
  orderBy: {
    createdAt: "desc",
  },
});
```

程序会等待数据库查询完成，再继续执行下面的页面渲染代码。

为什么能够这样写？

因为这是 Next.js 的服务端组件，不是普通的浏览器端组件。

接着看：

```tsx
{customers.map((customer) => (
  <tr key={customer.id.toString()}>
```

这里使用了 JavaScript 的 `map` 方法。

它的作用是遍历数组，将每一条客户记录转换成一个表格行。

例如：

```ts
const names = ["张三", "李四", "王五"];

names.map((name) => {
  return name;
});
```

最终会得到一个新的数组。

在 React 中，我们经常用 `map` 把数据转换成页面元素。

最后看：

```tsx
{customer.id.toString()}
```

这里为什么要把 ID 转换成字符串？

因为当前数据库主键使用的是 BigInt。

JavaScript 的 BigInt 不能直接作为普通 JSON 数值使用，在需要序列化为 JSON 或传递给某些前端数据结构时需要特别处理。

本篇先统一使用 `toString()` 转换为字符串，避免 BigInt 带来的序列化问题。

## 4. 运行项目

执行：

```bash
pnpm dev
```

打开浏览器访问：

```text
http://localhost:3000/admin/customers
```

如果数据库中已经有客户记录，就会看到真实的客户列表。
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/4465a74be16e4f7fae1d3e82e67547e1.png)

如果没有数据，则显示：

```text
暂无客户数据
```

这说明我们已经完成了从 Next.js 页面到 PostgreSQL 数据库的第一次完整读取。

# 十一、理解本篇几个重要概念

到这里，我们已经实际使用了 Prisma Client 的常用方法。

再把它们整理一下：

| 方法 | 用途 | 示例 |
|---|---|---|
| findMany | 查询多条记录 | prisma.customer.findMany() |
| findUnique | 查询唯一记录 | prisma.customer.findUnique() |
| create | 新增记录 | prisma.customer.create() |
| update | 修改记录 | prisma.customer.update() |
| delete | 删除记录 | prisma.customer.delete() |

这些方法都有一个共同特点：

**它们不是直接操作页面，而是负责与数据库进行交互。**

另外，还需要建立三个重要认识。

## 1. Prisma Client 不是数据库

PostgreSQL 才是真正保存数据的地方。

Prisma Client 只是帮助 TypeScript 程序访问数据库的工具。

即使我们重新生成 Prisma Client，也不会自动创建或者删除数据库中的业务数据。

## 2. 查询数据库是异步操作

例如：

```ts
const customers = await prisma.customer.findMany();
```

数据库查询需要经过网络连接、SQL 执行和结果返回，因此不是立即完成的普通函数调用。

使用 `async` 和 `await`，可以让我们以比较自然的方式编写异步代码。

## 3. 数据库操作应该放在服务端

数据库连接字符串中包含数据库账号和密码。

如果把 Prisma Client 放到浏览器端，不仅无法正常使用当前服务端数据库连接，还会造成严重的安全问题。

因此，本项目后续会继续采用：

- Server Components：读取并展示服务端数据。
- Server Actions：处理页面提交的业务操作。
- DAL / Service：集中组织服务端数据访问和权限校验。

本篇先直接在服务端页面中查询数据，后续随着业务复杂度增加，再逐步拆分数据访问层。

# 本篇小结

这一篇，我们真正开始使用 Prisma Client 操作 PostgreSQL。

我们学习了：

1. Prisma Client 根据 Schema 自动生成数据库访问接口。
2. `findMany` 查询多条记录。
3. `findUnique` 查询唯一记录。
4. `create` 新增记录。
5. `update` 修改记录。
6. `delete` 删除记录。
7. Next.js 服务端组件可以直接查询数据库。
8. BigInt 主键在展示和序列化时需要转换为字符串。

更重要的是，我们已经打通了一条完整的数据链路：

```text
Next.js 页面
     │
     ▼
Server Component
     │
     ▼
Prisma Client
     │
     ▼
PostgreSQL
     │
     ▼
返回客户数据
     │
     ▼
页面展示
```

这意味着我们的英语教学平台已经不再是一个只有静态页面的项目，而是开始具备真正的数据库访问能力。