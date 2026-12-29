 @[TOC](目录)

前面我们已经完成了用户管理、角色权限、数据权限、客户管理、跟进记录和客户生命周期。

随着业务功能逐渐增加，一个问题开始变得重要：

**如何证明这些功能不仅能运行，而且在各种异常情况下依然正确？**

例如：

- 销售 A 能不能修改销售 B 的客户？
- 没有跟进权限的用户能不能添加跟进记录？
- 两个人同时修改一个客户阶段，会不会产生错误的历史记录？
- 创建客户成功，但审计日志写入失败，客户数据会不会仍然留在数据库？
- 客户进入已报名阶段后，会不会继续出现在待跟进列表？

这些问题不能只靠页面手工点击来验证。

本篇开始为项目建立自动化测试体系，重点测试 Service 层，并且直接连接真实 PostgreSQL。

# 一、为什么要引入自动化测试

我们现在的业务代码已经不只是简单的增删改查。

以客户阶段修改为例，一次操作涉及：

1. 检查用户是否登录。
2. 检查是否具有 `customer:follow` 权限。
3. 获取当前用户的数据范围。
4. 查询客户是否属于当前用户。
5. 检查阶段流转规则。
6. 更新客户阶段。
7. 写入阶段历史。
8. 写入审计日志。

这是一条完整的业务链路。

如果只测试前端按钮是否显示，无法证明后端真正阻止了越权操作。

如果只 Mock Prisma，虽然可以模拟数据库方法返回什么，但无法验证：

- 数据库外键约束是否生效。
- SQL 查询条件是否正确。
- 事务是否真正回滚。
- 并发事务是否发生冲突。
- 数据库实际保存的数据是否符合预期。

因此，我们采用三层测试体系。

# 二、测试框架和分层策略

本项目使用三个工具：

| 层次 | 工具 | 主要职责 |
|---|---|---|
| 纯函数测试 | Vitest | Schema、阶段流转规则、日期计算 |
| Service 集成测试 | Vitest + PostgreSQL | 权限、数据范围、事务、业务规则 |
| 页面端到端测试 | Playwright | 登录、客户新增、跟进、阶段修改 |

## 2.1 Vitest

Vitest 是基于 Vite 的 JavaScript / TypeScript 测试框架。

它负责运行测试用例、组织测试生命周期、执行断言和生成测试报告。

我们主要使用：

- `describe`：组织测试场景。
- `it`：定义一个测试用例。
- `expect`：验证结果。
- `beforeEach`：每个测试执行前准备数据。
- `afterAll`：测试结束后释放资源。
- `vi.mock`：模拟指定模块。

这里需要特别强调：

**我们只 Mock 登录会话，不 Mock Prisma。**

这样既能控制当前操作人是谁，又能让权限查询、数据范围查询和业务数据操作真正经过 PostgreSQL。

## 2.2 Playwright

Playwright 用于浏览器端到端测试。

它可以启动浏览器，模拟用户操作，验证页面是否正确完成业务流程。

例如：

```text
打开登录页面
    ↓
输入账号密码
    ↓
登录成功
    ↓
进入客户列表
    ↓
新增客户
    ↓
添加跟进记录
    ↓
修改客户阶段
    ↓
验证页面显示
```

Playwright 不需要覆盖每个按钮、每个抽屉和每种样式。

我们只保留少量真正有业务价值的端到端流程。

## 2.3 为什么 Service 测试投入最多

我们这个项目的业务规则主要集中在 Service 层。

权限、数据范围、事务、阶段流转、删除保护，都在这里执行。

因此测试资源应该这样分配：

- 纯函数测试：少量。
- Service 集成测试：重点。
- 页面端到端测试：少量。

不要为了追求测试数量，把大量时间花在按钮点击和静态展示上。

# 三、测试文件放在哪里

在项目根目录新增：

```text
tests/
├── mocks/
│   └── server-only.ts
├── unit/
│   └── customers/
│       ├── customer-schema.test.ts
│       └── customer-stage.test.ts
├── integration/
│   └── customers/
│       └── customer-lifecycle.test.ts
└── setup.ts

vitest.config.ts
.env.test
```

目录职责：

| 目录 | 说明 |
|---|---|
| `tests/unit` | 纯函数和 Schema 测试 |
| `tests/integration` | 真实数据库 Service 测试 |
| `tests/mocks` | 测试运行时需要替代的非业务模块 |
| `tests/setup.ts` | 测试数据库安全检查和数据清理 |
| `vitest.config.ts` | Vitest 配置 |
| `.env.test` | 测试数据库连接配置 |

测试文件按照业务模块组织。

例如客户模块的测试放在 `tests/integration/customers/`，以后用户、角色等模块也使用相同的结构。

# 四、安装 Vitest

在项目根目录执行：

```bash
pnpm add -D vitest dotenv-cli
```

这里安装两个开发依赖：

- `vitest`：测试运行框架。
- `dotenv-cli`：执行命令时加载指定环境变量文件。

本篇暂时不安装 Playwright。先把 Service 测试基础设施搭起来，等浏览器端到端流程开始建设时再引入。

# 五、配置 Vitest

在项目根目录创建：

`vitest.config.ts`

```ts
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(
        new URL("./tests/mocks/server-only.ts", import.meta.url),
      ),
    },
  },

  test: {
    environment: "node",

    clearMocks: true,
    restoreMocks: true,

    // 多个集成测试文件共用一个数据库，禁止并行执行文件
    fileParallelism: false,

    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: ["./tests/setup.ts"],
        },
      },
    ],
  },
});
```

这里使用 Vitest 3.2 及以上版本支持的 Projects 配置，将测试分成两个独立项目。

## 5.1 为什么要拆成两个项目

如果把 `tests/setup.ts` 配置在顶层：

```ts
test: {
  setupFiles: ["./tests/setup.ts"],
}
```

那么所有测试都会执行数据库初始化和清理。

这会产生两个问题：

第一，纯函数测试也需要连接 PostgreSQL。

第二，执行 `pnpm test` 时如果没有加载 `.env.test`，测试启动就可能失败。

现在我们把 `setupFiles` 只放在 `integration` 项目中。

这样：

- `unit` 只运行纯函数测试，不连接数据库。
- `integration` 运行真实数据库测试，启动前执行安全检查和数据清理。

## 5.2 为什么关闭文件并行

Vitest 默认可能并行运行多个测试文件。

但我们的集成测试共用同一个 PostgreSQL 测试库，每个测试文件又会在用例开始前清理数据。

假设两个文件同时运行：

```text
文件 A：创建销售 A
文件 B：清空数据库
文件 A：查询销售 A
```

文件 A 就可能因为文件 B 的清理操作而随机失败。

因此设置：

```ts
fileParallelism: false
```

让集成测试文件依次运行。

这并不意味着测试用例之间不需要隔离。每个用例仍然需要通过 `beforeEach` 清理数据库。

## 5.3 处理 server-only

创建：

`tests/mocks/server-only.ts`

```ts
export {};
```

这是为了让 Vitest 加载服务端模块，不是 Mock Service 的业务逻辑。

Prisma 仍然使用项目真实的客户端和 PostgreSQL 连接。

# 六、创建独立的测试数据库

这是本篇最重要的环境准备。

**测试不能连接开发数据库，更不能连接生产数据库。**

我们单独创建一个 PostgreSQL 数据库：

```sql
CREATE DATABASE english_teaching_platform_test;
```

创建完成后，在项目根目录新增：

`.env.test`

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/english_teaching_platform_test?schema=public"

ALLOW_TEST_DATABASE_RESET=1
```

把用户名、密码和数据库地址改成自己的 PostgreSQL 配置。

这里有两个要求：

1. 数据库名称必须以 `_test` 结尾。
2. `ALLOW_TEST_DATABASE_RESET` 必须明确设置为 `1`。

测试执行前会检查这两个条件，避免误清理开发数据库。

`.env.test` 不要提交到 Git，真实数据库密码不要进入仓库。

## 6.1 添加测试执行命令

修改项目根目录的 `package.json`。

在现有 scripts 中增加：

```json
{
  "scripts": {
    "test": "vitest run --project unit",
    "test:watch": "vitest --project unit",
    "test:db": "dotenv run -f .env.test -- vitest run --project integration",
    "db:test:migrate": "dotenv run -f .env.test -- prisma migrate deploy"
  }
}
```

保留原来的 `dev`、`build`、`start`、`lint` 和 `db:seed` 命令。

现在有四个测试相关命令：

| 命令 | 作用 |
|---|---|
| `pnpm test` | 执行纯函数测试 |
| `pnpm test:watch` | 监听纯函数测试文件变化 |
| `pnpm test:db` | 加载测试环境变量，执行真实数据库测试 |
| `pnpm db:test:migrate` | 在测试数据库执行迁移 |

这些命令通过 `dotenv run -f .env.test` 加载测试数据库连接，不会读取开发环境的 `.env`。

这里要注意 dotenv-cli 11 的命令格式：必须使用 `dotenv run -f <文件> -- <命令>`，旧版本的 `dotenv -e <文件> -- <命令>` 已经不再支持。

## 6.2 使用迁移创建测试库结构

不要手工建表。

我们已经有 Prisma Migration，直接使用：

```bash
pnpm db:test:migrate
```

这个命令会按照项目已有的迁移文件，在测试数据库中创建完整结构。

这里使用 `migrate deploy`，而不是 `migrate dev`。

因为测试环境只需要执行已经生成的迁移，不需要在测试时交互式生成新的迁移文件。

**注意：每次项目新增数据库迁移，都需要重新执行一次 `pnpm db:test:migrate`，让测试数据库结构跟上最新 Schema。**

然后生成 Prisma Client：

```bash
pnpm exec prisma generate
```

这样测试数据库使用的表结构就与项目当前迁移保持一致。

# 七、测试启动时保护数据库

每个测试用例都需要独立的数据环境。

例如第一个用例创建销售 A 和销售 B，第二个用例不应该受到第一个用例数据的影响。

我们采用：

**每个测试用例执行前，清理测试库中的业务数据。**

创建：

`tests/setup.ts`

```ts
import {
  afterAll,
  beforeEach,
} from "vitest";

import { prisma } from "@/lib/prisma";

// 检查测试数据库连接
function assertTestDatabase() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("缺少 DATABASE_URL");
  }

  if (process.env.NODE_ENV !== "test") {
    throw new Error("测试必须在 NODE_ENV=test 环境中执行");
  }

  if (process.env.ALLOW_TEST_DATABASE_RESET !== "1") {
    throw new Error("没有明确允许清理测试数据库");
  }

  const url = new URL(connectionString);

  const databaseName = decodeURIComponent(
    url.pathname.replace(/^\/+/, ""),
  );

  if (!databaseName.endsWith("_test")) {
    throw new Error(
      `拒绝清理非测试数据库：${databaseName}`,
    );
  }
}

// 每个用例执行前清理数据
beforeEach(async () => {
  assertTestDatabase();

  await prisma.auditLog.deleteMany();

  await prisma.customerStageLog.deleteMany();

  await prisma.customerFollowUp.deleteMany();

  await prisma.customer.deleteMany();

  await prisma.roleDataScope.deleteMany();

  await prisma.rolePermission.deleteMany();

  await prisma.userRole.deleteMany();

  await prisma.role.deleteMany();

  await prisma.user.deleteMany();
});

// 测试结束后释放数据库连接
afterAll(async () => {
  await prisma.$disconnect();
});
```

清理顺序不能随意调整。

因为数据库存在外键约束，必须先清理依赖数据，再清理被依赖的数据。

另外，`beforeEach` 的安全检查在执行任何删除操作之前运行。

这样即使有人误把开发数据库连接配置传给测试，也不会直接清空数据。

# 八、只 Mock 登录会话

接下来解决一个问题：

Service 如何知道当前登录的是销售 A？

正常运行时，项目通过：

```text
requireUser()
    ↓
getSession()
    ↓
Better Auth
    ↓
当前登录用户
```

测试中不需要真正登录。

我们只需要让 `requireUser()` 返回指定用户，其他所有权限和数据范围判断都继续执行真实代码。

在测试文件中使用：

```ts
vi.mock("@/features/auth/session", () => ({
  requireUser: vi.fn(),
}));
```

然后在用例中设置当前用户：

```ts
vi.mocked(requireUser).mockResolvedValue(user);
```

这里模拟的是身份来源，而不是业务权限。

权限仍然来自数据库中的：

- User
- Role
- UserRole
- RolePermission
- RoleDataScope

这正是我们希望验证的部分。

# 九、编写测试数据工厂

真实数据库测试离不开测试数据。

我们需要封装几个通用方法：

- 创建销售用户。
- 创建角色和权限。
- 配置数据范围。
- 创建客户。
- 设置当前登录用户。
- 生成审计操作人。

创建：

`tests/integration/customers/customer-lifecycle.test.ts`

先写测试所需的基础代码：

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";

import { requireUser } from "@/features/auth/session";

import { changeCustomerStage } from "@/features/customers/service";

import { CustomerNotFoundError } from "@/features/customers/errors";

import type { AuditActor } from "@/features/audit/types";

// 只模拟登录会话
vi.mock("@/features/auth/session", () => ({
  requireUser: vi.fn(),
}));

// 创建 SELF 销售用户
async function createSales() {
  const user = await prisma.user.create({
    data: {
      id: randomUUID(),
      name: "测试销售",
      email: `${randomUUID()}@test.local`,
      status: "active",
    },
  });

  const role = await prisma.role.create({
    data: {
      name: "销售角色",
      code: `sales_${randomUUID()}`,
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: [
      {
        roleId: role.id,
        permission: "customer:read",
      },
      {
        roleId: role.id,
        permission: "customer:follow",
      },
    ],
  });

  await prisma.roleDataScope.create({
    data: {
      roleId: role.id,
      resource: "customer",
      scope: "SELF",
    },
  });

  await prisma.userRole.create({
    data: {
      userId: user.id,
      roleId: role.id,
    },
  });

  return user;
}

// 创建客户
async function createCustomer(ownerId: string) {
  return prisma.customer.create({
    data: {
      name: "测试客户",
      phone: "13800000000",
      source: "referral",
      ownerId,
    },
  });
}

// 设置当前登录用户
function loginAs(user: {
  id: string;
  name: string;
  email: string;
  status: string | null;
}) {
  vi.mocked(requireUser).mockResolvedValue(
    user as Awaited<ReturnType<typeof requireUser>>,
  );
}

// 构造审计操作人
function actorOf(user: {
  id: string;
  name: string;
  email: string;
}): AuditActor {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}
```

这里的 `createSales()` 做了几件事情：

1. 创建一个真实用户。
2. 创建一个真实角色。
3. 为角色写入客户查看和跟进权限。
4. 为角色配置 SELF 数据范围。
5. 将角色分配给用户。

因此，当 Service 调用权限和数据范围方法时，Prisma 会真正查询 PostgreSQL。

我们没有直接在测试中伪造一个“拥有 SELF 权限的对象”。

这点非常重要。

# 十、编写第一组 Service 测试

本篇不仅测试越权失败，还要测试正常用户能够成功修改自己的客户。

如果只测试拒绝场景，造数或权限配置出错时，可能出现所有人都被拒绝，但越权测试仍然通过的假阳性。

因此，我们先测试正向流程，再测试越权流程。

## 10.1 SELF 用户可以修改自己的客户阶段

```ts
describe("客户生命周期 Service", () => {
  beforeEach(() => {
    vi.mocked(requireUser).mockReset();
  });

  it("SELF 用户可以修改自己客户的阶段", async () => {
    const a = await createSales();

    const customer = await createCustomer(a.id);

    loginAs(a);

    await changeCustomerStage(
      {
        customerId: customer.id.toString(),
        toStage: "following",
      },
      actorOf(a),
    );

    const saved = await prisma.customer.findUniqueOrThrow({
      where: {
        id: customer.id,
      },
    });

    expect(saved.stage).toBe("following");
  });
});
```

这条用例验证：

- 用户能正常通过身份校验。
- 用户角色和权限配置正确。
- SELF 数据范围允许访问自己的客户。
- 阶段流转规则允许 `new` 进入 `following`。
- Service 成功更新了数据库。

## 10.2 SELF 用户不能修改其他人的客户阶段

继续增加：

```ts
it("SELF 用户不能修改其他人的客户阶段", async () => {
  const a = await createSales();

  const b = await createSales();

  const customer = await createCustomer(b.id);

  loginAs(a);

  await expect(
    changeCustomerStage(
      {
        customerId: customer.id.toString(),
        toStage: "following",
      },
      actorOf(a),
    ),
  ).rejects.toThrow(CustomerNotFoundError);

  const saved = await prisma.customer.findUnique({
    where: {
      id: customer.id,
    },
    select: {
      stage: true,
    },
  });

  expect(saved?.stage).toBe("new");
});
```

测试流程：

```text
创建销售 A
    ↓
创建销售 B
    ↓
创建属于 B 的客户
    ↓
设置当前登录用户为 A
    ↓
A 尝试修改 B 的客户阶段
    ↓
Service 查询客户时应用 SELF 范围
    ↓
查询不到客户
    ↓
抛出 CustomerNotFoundError
```

这里不是客户真的不存在。

而是对于当前 SELF 用户来说，这个客户不在自己的数据范围内。

这样可以避免通过异常信息泄露其他销售的客户是否存在。

除了验证异常，我们还回查数据库，确认客户阶段没有变化。

# 十一、执行第一轮测试

测试命令已经在 6.1 节添加到 `package.json`。

第一次执行前，先确认测试数据库结构是最新的：

```bash
pnpm db:test:migrate
```

然后执行集成测试：

```bash
pnpm test:db
```

注意：每次新增 Prisma Migration 后，都要重新执行 `pnpm db:test:migrate`，确保测试数据库结构与项目迁移保持一致。

如果环境和测试代码都正确，应该看到类似结果：

```text
✓ tests/integration/customers/customer-lifecycle.test.ts
  ✓ 客户生命周期 Service
    ✓ SELF 用户可以修改自己客户的阶段
    ✓ SELF 用户不能修改其他人的客户阶段

Test Files  1 passed
Tests       2 passed
```

具体耗时和报告格式以本地 Vitest 运行结果为准。

# 十二、后续需要覆盖哪些测试

第一组测试跑通后，按照业务风险逐步补齐。

## 12.1 纯函数和 Schema 测试

位置：

```text
tests/unit/customers/
```

主要覆盖：

| 测试对象 | 验证内容 |
|---|---|
| `changeCustomerStageSchema` | 流失必须填写原因 |
| `CUSTOMER_STAGE_TRANSITIONS` | 非法阶段流转不能通过 |
| `createCustomerFollowUpSchema` | 跟进内容和时间格式校验 |
| 北京时间范围 | 今天 23:59 在范围内，明天 00:00 不在范围内 |

纯函数测试不需要连接 PostgreSQL。

## 12.2 Service 集成测试

位置：

```text
tests/integration/customers/
```

优先补充：

| 业务 | 测试场景 |
|---|---|
| 客户修改 | SELF 用户不能修改别人的客户 |
| 客户删除 | SELF 用户不能删除别人的客户 |
| 添加跟进 | SELF 用户不能跟进别人的客户 |
| 阶段修改 | SELF 用户不能修改别人的客户阶段 |
| 历史查询 | SELF 用户不能查看别人的阶段历史 |
| 缺少权限 | 没有对应写权限的用户必须被拒绝 |
| 阶段流转 | 不允许的阶段变化必须失败 |
| 首次跟进 | 自动推进到跟进中 |
| 跟进记录人 | 必须是当前登录用户 |
| 下次跟进时间 | 留空时清空客户原有计划 |
| 删除保护 | 存在跟进或阶段历史时不能删除 |
| 并发 | 两人同时修改同一客户阶段，不能产生两条错误历史 |
| 事务 | 审计写入失败时，业务数据必须回滚 |

特别是事务测试，可以通过数据库触发器或其他受控方式让审计写入失败，再确认客户和阶段历史都没有留下半成品。

这类测试必须连接真实数据库。

## 12.3 Playwright 端到端测试

位置：

```text
tests/e2e/
```

后续只保留一两条核心流程：

```text
登录
  ↓
新增客户
  ↓
添加跟进
  ↓
自动进入跟进中
  ↓
修改阶段
  ↓
验证阶段历史
```

页面的样式、抽屉展开和关闭等细节，仍然可以手工检查，不必全部转成自动化测试。

# 十三、测试失败不能修改业务逻辑来迁就测试

以后让 AI 帮助补充测试时，要明确要求：

1. 先阅读当前 Service 和真实 Prisma Schema。
2. 测试使用真实 PostgreSQL，不允许 Mock Prisma。
3. 只允许 Mock 登录会话。
4. 测试数据通过真实数据库创建。
5. 测试失败时先报告失败原因。
6. 不允许为了让测试通过而修改业务逻辑或放宽断言。
7. 如果发现业务代码有问题，先说明问题和修复方案，确认后再修改。

还有一个很有效的验证办法：

**故意删除一处数据范围条件，再执行测试。**

例如，在 `changeCustomerStage` 中临时删除：

```ts
...scopeWhere,
```

然后重新执行：

```bash
pnpm test:db
```

如果测试设计正确，原本应该失败的越权测试就会变成失败用例。

这证明测试真正验证了数据权限，而不是只验证代码能够正常执行。

验证完成后，立即恢复业务代码。

# 本篇小结

这一篇我们建立了第一套自动化测试基础设施：

- 使用 Vitest 作为测试框架。
- 将纯函数测试和数据库集成测试拆成两个项目。
- 使用独立 PostgreSQL 测试数据库。
- 通过 Prisma Migration 创建测试表结构。
- 只 Mock 登录会话，真实执行权限和数据范围查询。
- 每个用例执行前清理测试数据。
- 完成 SELF 用户正向修改和越权拒绝两条测试。

后续再逐步覆盖缺少权限、阶段流转、并发、删除保护和事务回滚。

**测试的价值不是证明代码没有错误，而是让错误能够被稳定地发现，并且在下一次修改代码时不会悄悄回来。**
