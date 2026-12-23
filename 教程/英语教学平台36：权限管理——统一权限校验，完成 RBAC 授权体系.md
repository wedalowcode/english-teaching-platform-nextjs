@[TOC](目录)

前面我们已经完成了角色管理、角色成员管理和角色权限分配。

现在数据库中已经有了三种关系：

- `UserRole`：用户属于哪些角色。
- `RolePermission`：角色拥有哪些权限。
- `Role`：角色的基本信息。

但是，目前项目的授权机制仍然停留在管理员邮箱白名单上。

例如，角色管理页面使用 `requireAdmin()`，用户管理 Action 使用 `isAdmin()`。这意味着，即使我们已经给某个普通用户分配了角色和权限，他仍然不能真正使用这些权限。

本篇要完成的，就是把这套关系真正接入系统。

# 一、本篇要实现什么

最终形成下面这条授权链路：

```text
用户登录
   │
   ▼
查询 UserRole
   │
   ▼
查询角色拥有的 RolePermission
   │
   ▼
计算当前用户的有效权限
   │
   ├── 菜单：过滤不可见的菜单
   │
   ├── 按钮：隐藏无权操作的按钮
   │
   ├── 页面：无权访问时拦截
   │
   └── Action：服务端再次校验
                    │
                    ▼
               Service 数据保护
```

这里有一个重要原则：

**菜单和按钮只是控制显示，真正的安全边界必须在服务端。**

用户可以通过地址栏直接访问页面，也可以绕过前端直接调用 Server Action。因此，不能因为按钮隐藏了，就认为操作已经安全。

本篇分为六个部分：

1. 先把原管理员迁移到 `super_admin` 角色。
2. 统一计算当前用户权限。
3. 菜单和按钮根据权限显示。
4. 页面、查询函数和 Action 接入权限校验。
5. Service 层补充权限范围和超管保护。
6. 完整验证授权链路。

# 二、先迁移超级管理员

这是整个改造中最重要的顺序问题。

当前系统仍然依赖 `ADMIN_EMAILS` 邮箱白名单。如果直接把页面和 Service 中的 `requireAdmin()` 替换成角色权限检查，而数据库中又没有给原管理员分配 `super_admin` 角色，就会把自己锁在系统外面。

因此，必须先完成迁移，再接入新的授权机制。

## 2.1 确认 Seed 初始化顺序

当前项目的 `prisma/seed.ts` 已经会：

1. 创建 `super_admin` 系统角色。
2. 创建初始管理员账号。
3. 创建用户和密码凭证。

但还需要把原来的管理员账号关联到 `super_admin` 角色。

## 2.2 增加超管成员绑定函数

在 `prisma/seed.ts` 中增加：

```ts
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
```

这里增加了一个重要判断：

```ts
if (activeMemberCount > 0) {
  return;
}
```

只有数据库中还没有任何启用的超管成员时，才会执行原管理员白名单迁移。

这样可以避免以后每次执行 Seed，都把已经撤销超管身份的账号重新加回来。

注意：这段逻辑适用于首次迁移和初始化。如果系统已经有超管成员，后来又确实需要迁移一批历史管理员，应由管理员通过正式的角色成员管理功能处理，而不是依赖 Seed 自动恢复。

## 2.3 调整 Seed 执行顺序

在 `main()` 中，确保顺序如下：

```ts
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
```

如果项目现有函数名称不同，保留原来的初始化函数，只需要保证上述执行顺序。

## 2.4 执行迁移并检查数据库

执行：

```bash
pnpm prisma db seed
```

然后打开 Prisma Studio：

```bash
pnpm prisma studio
```

检查两张表。

**Role**

确认存在：

```text
code = super_admin
```

**UserRole**

确认原管理员用户 ID 与 `super_admin` 角色 ID 已经建立关联。

同时确认关联用户的状态为 `active`。

只有确认数据库中已经存在启用的超管成员，才继续后面的授权机制切换。

# 三、统一计算当前用户权限

## 3.1 新建权限计算模块

新建：

`src/features/permissions/access.ts`

```ts
import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { requireUser } from "@/features/auth/session";
import { prisma } from "@/lib/prisma";

import { isPermissionCode } from "./constants";

import type { PermissionCode } from "./constants";

export const SUPER_ADMIN = "super_admin";

// 获取当前登录用户的授权信息
export const getAccess = cache(async () => {
  // 确认用户已经登录且账号处于启用状态
  const user = await requireUser();

  const rows = await prisma.userRole.findMany({
    where: {
      userId: user.id,
    },
    select: {
      role: {
        select: {
          code: true,
          permissions: {
            select: {
              permission: true,
            },
          },
        },
      },
    },
  });

  const isSuperAdmin = rows.some(
    (item) => item.role.code === SUPER_ADMIN,
  );

  // 多个角色的权限取并集
  // 过滤数据库中可能存在的无效权限编码
  const permissions = [
    ...new Set(
      rows.flatMap((item) =>
        item.role.permissions
          .map((permission) => permission.permission)
          .filter(isPermissionCode),
      ),
    ),
  ];

  return {
    user,
    isSuperAdmin,
    permissions,
  };
});

// 判断当前用户是否拥有指定权限
export async function can(code: PermissionCode) {
  const access = await getAccess();

  return (
    access.isSuperAdmin ||
    access.permissions.includes(code)
  );
}

// 页面和查询函数使用：无权访问时跳转
export async function requirePermission(
  code: PermissionCode,
) {
  if (!(await can(code))) {
    redirect("/forbidden");
  }
}

// 写操作使用：无权执行时抛出业务异常
export class PermissionDeniedError extends Error {
  constructor() {
    super("无权执行此操作");
    this.name = "PermissionDeniedError";
  }
}

export async function assertPermission(
  code: PermissionCode,
) {
  if (!(await can(code))) {
    throw new PermissionDeniedError();
  }
}

// 判断目标权限是否全部处于操作者权限范围内
export function hasPermissionScope(
  actorPermissions: PermissionCode[],
  targetPermissions: string[],
) {
  const actorSet = new Set(actorPermissions);

  return targetPermissions
    .filter(isPermissionCode)
    .every((code) => actorSet.has(code));
}
```

这里把服务端授权分成了两种方式：

- `requirePermission()`：页面和查询函数使用，无权时跳转。
- `assertPermission()`：写操作使用，无权时抛出业务异常。

为什么要区分？

页面访问本身需要跳转到无权限页面；但 Server Action 需要返回 `ActionResult`，不能把重定向异常当成普通业务错误处理。

Service 中的写操作也不应该依赖 `redirect()`，而应该抛出业务异常，由 Action 统一转换为失败结果。

## 3.2 为什么使用 cache？

`getAccess()` 使用了 React 的 `cache()`。

同一次服务端请求中，如果布局、页面、查询函数都需要获取当前用户权限，就不需要反复查询数据库。

例如：

```ts
const access = await getAccess();

const allowed = await can("user:read");
```

`can()` 内部也会调用 `getAccess()`，可以复用同一次请求中的计算结果。

这里的缓存不是永久保存权限，也不是用来替代数据库授权数据。用户的角色和权限变化后，新的请求会重新计算。

## 3.3 确认禁用账号不能继续访问

当前项目的：

`src/features/auth/session.ts`

已经通过 `requireUser()` 检查用户状态：

```ts
if (session.user.status !== "active") {
  redirect("/login");
}
```

因此，`getAccess()` 通过 `requireUser()` 获取用户时，已经包含了账号状态检查。

用户被禁用后，原有 Session 也会被清理，不能继续使用旧会话。

# 四、菜单、按钮和页面接入权限

## 4.1 创建权限 Provider

新建：

`src/features/permissions/provider.tsx`

```tsx
"use client";

import {
  createContext,
  useContext,
} from "react";

import type { ReactNode } from "react";
import type { PermissionCode } from "./constants";

type PermissionContextValue = {
  isSuperAdmin: boolean;
  permissions: PermissionCode[];
};

const PermissionContext =
  createContext<PermissionContextValue>({
    isSuperAdmin: false,
    permissions: [],
  });

export function PermissionProvider({
  value,
  children,
}: {
  value: PermissionContextValue;
  children: ReactNode;
}) {
  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
}

export function useCan() {
  const { isSuperAdmin, permissions } =
    useContext(PermissionContext);

  return (code: PermissionCode) =>
    isSuperAdmin || permissions.includes(code);
}
```

Provider 只负责把服务端计算好的权限传给客户端。

客户端不直接查询数据库，也不负责重新计算用户角色。

## 4.2 在后台布局中提供权限

修改：

`src/app/admin/layout.tsx`

增加导入：

```tsx
import { getAccess } from "@/features/permissions/access";
import { PermissionProvider } from "@/features/permissions/provider";
```

在布局中获取权限：

```tsx
const user = await requireUser();
const access = await getAccess();
```

然后将原来的后台布局内容放进 Provider：

```tsx
return (
  <PermissionProvider
    value={{
      isSuperAdmin: access.isSuperAdmin,
      permissions: access.permissions,
    }}
  >
    {/* 原来的 SidebarProvider、Sidebar、Header 和 children */}
  </PermissionProvider>
);
```

这里保留项目原来的布局结构，不需要重写侧边栏和 Header。

如果构建时出现未缓存数据或静态预渲染相关错误，再根据实际错误调整异步组件边界，必要时使用 `Suspense`。不要为了增加 Suspense 而把权限查询移到客户端。

## 4.3 给菜单配置增加 permission

修改：

`src/config/menu.ts`

增加权限类型：

```ts
import type { PermissionCode } from "@/features/permissions/constants";
```

在菜单类型中增加：

```ts
permission?: PermissionCode;
```

然后给菜单配置权限：

```ts
{
  title: "用户管理",
  href: "/admin/users",
  icon: Users,
  permission: "user:read",
},
{
  title: "角色管理",
  href: "/admin/roles",
  icon: Shield,
  permission: "role:read",
},
```

这里使用的是已经在 `constants.ts` 中定义的权限编码。

如果写成不存在的权限码，TypeScript 会提示类型错误。

## 4.4 修改侧边栏过滤菜单

修改：

`src/components/admin/admin-sidebar.tsx`

导入：

```tsx
import { useCan } from "@/features/permissions/provider";
```

组件中：

```tsx
const can = useCan();
```

将原来的菜单遍历逻辑调整为先过滤：

```tsx
{adminMenus.map((group) => {
  const visibleItems = group.items.filter(
    (item) =>
      !item.permission || can(item.permission),
  );

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <SidebarGroup key={group.title}>
      <SidebarGroupLabel>
        {group.title}
      </SidebarGroupLabel>

      <SidebarGroupContent>
        <SidebarMenu>
          {visibleItems.map((item) => {
            const Icon = item.icon;

            return (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  isActive={item.href === activeHref}
                  render={<Link href={item.href} />}
                >
                  <Icon />
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
})}
```

这样，没有权限的菜单不会显示；一个分组内所有菜单都不可见时，整个分组也会隐藏。

如果项目菜单存在多级子菜单，应先递归过滤子菜单，再判断父级是否还有可见子项。

## 4.5 按钮也使用同一份权限

例如角色管理页面的新增按钮：

```tsx
{can("role:create") && (
  <Button onClick={() => setCreateOpen(true)}>
    <Plus />
    新增角色
  </Button>
)}
```

角色操作权限：

| 操作 | 权限编码 |
|---|---|
| 查看角色 | `role:read` |
| 新增角色 | `role:create` |
| 修改角色 | `role:update` |
| 删除角色 | `role:delete` |
| 分配用户 | `role:assign_users` |
| 分配权限 | `role:assign_permission` |

用户操作权限：

| 操作 | 权限编码 |
|---|---|
| 查看用户 | `user:read` |
| 新增用户 | `user:create` |
| 修改用户 | `user:update` |
| 删除用户 | `user:delete` |
| 重置密码 | `user:reset_password` |
| 启用禁用 | `user:change_status` |

注意：上面两个用户权限码需要先在第35篇的权限清单中定义，否则 TypeScript 会报类型错误。

修改：

`src/features/permissions/constants.ts`

在用户管理权限组中增加：

```ts
{ code: "user:reset_password", label: "重置密码" },
{ code: "user:change_status", label: "启用禁用" },
```

这样权限定义、菜单、按钮和服务端校验使用的是同一套权限编码。

# 五、页面、查询函数和 Action 接入权限

## 5.1 页面访问使用 requirePermission

修改：

`src/app/admin/roles/page.tsx`

将原来的管理员检查：

```ts
await requireAdmin();
```

替换为：

```ts
await requirePermission("role:read");
```

用户管理页面：

`src/app/admin/users/page.tsx`

使用：

```ts
await requirePermission("user:read");
```

不要只改两个列表页。

还需要检查所有后台子页面，例如：

```text
/admin/roles/[roleId]/users
/admin/roles/[roleId]/permissions
/admin/audit
```

分别使用对应权限：

```ts
// 角色成员页面
await requirePermission("role:assign_users");

// 角色权限页面
await requirePermission("role:assign_permission");

// 审计日志页面
await requirePermission("audit:read");
```

如果审计日志页面的权限码还没有定义，应先在权限清单中增加，再接入页面。

**所有后台页面都要逐一检查，不能因为父级菜单隐藏了，就认为子页面已经受到保护。**

## 5.2 查询 Service 使用 requirePermission

查询函数需要在服务端保护。

例如：

`src/features/roles/service.ts`

角色列表查询：

```ts
await requirePermission("role:read");
```

角色成员查询：

```ts
await requirePermission("role:assign_users");
```

角色权限查询：

```ts
await requirePermission("role:assign_permission");
```

用户列表查询：

`src/features/users/service.ts`

```ts
await requirePermission("user:read");
```

原则是：谁负责读取什么数据，就在对应的服务端查询函数中检查什么权限。

## 5.3 Action 使用 can 返回失败结果

Action 负责接收客户端请求，因此需要返回统一的 `ActionResult`。

例如角色创建 Action：

```ts
const currentUser = await requireUser();

if (!(await can("role:create"))) {
  return {
    success: false,
    message: "无权执行此操作",
  };
}
```

用户删除 Action：

```ts
const currentUser = await requireUser();

if (!(await can("user:delete"))) {
  return {
    success: false,
    message: "无权执行此操作",
  };
}
```

按照下面的权限关系逐个替换：

| Action | 权限 |
|---|---|
| `createRoleAction` | `role:create` |
| `updateRoleAction` | `role:update` |
| `deleteRoleAction` | `role:delete` |
| `addRoleMembersAction` | `role:assign_users` |
| `removeRoleMemberAction` | `role:assign_users` |
| `listAvailableRoleMembersAction` | `role:assign_users` |
| `saveRolePermissionsAction` | `role:assign_permission` |
| `createUserAction` | `user:create` |
| `updateUserAction` | `user:update` |
| `deleteUserAction` | `user:delete` |
| `resetUserPasswordAction` | `user:reset_password` |
| `changeUserStatusAction` | `user:change_status` |

注意：这里使用的是前文已有的 `listAvailableRoleMembersAction`，不要另外创建一个名称不同的 `listSelectableUsersAction`。

每个 Action 都保留原来的输入校验、业务异常处理和审计逻辑，只替换授权判断。

## 5.4 Service 写操作使用 assertPermission

Service 是业务操作的最终保护层。

例如：

```ts
export async function createRole(
  values: CreateRoleValues,
  actor: AuditActor,
) {
  await assertPermission("role:create");

  // 保留原来的事务、创建和审计逻辑
}
```

修改、删除角色：

```ts
await assertPermission("role:update");
```

```ts
await assertPermission("role:delete");
```

用户管理的创建、修改、删除、重置密码和启用禁用，也分别使用对应权限。

这里有一个关键区别：

- 页面使用 `requirePermission()`，无权时跳转。
- Action 使用 `can()`，无权时返回 `ActionResult`。
- Service 写操作使用 `assertPermission()`，无权时抛出业务异常。

Action 和 Service 都检查权限并不是重复设计。Action 负责友好返回，Service 负责保护业务操作本身。

Action 的 `catch` 中需要识别 `PermissionDeniedError`：

```ts
if (error instanceof PermissionDeniedError) {
  return {
    success: false,
    message: "无权执行此操作",
  };
}
```

如果 Action 中还存在可能触发 Next.js 重定向的调用，`catch` 中应先执行：

```ts
unstable_rethrow(error);
```

避免把框架控制流异常当作普通业务错误。

# 六、Service 层补充权限范围和超管保护

到这里，普通用户已经可以根据角色权限访问功能。

但还有一个问题：

**拥有某项管理权限，不代表可以无限制地管理所有对象。**

例如，一个用户拥有 `user:reset_password`，如果可以随意重置任何用户的密码，就可能接管一个权限比自己更高的普通账号。

因此，必须增加权限范围检查。

## 6.1 判断目标角色是否超出操作者权限范围

在：

`src/features/permissions/access.ts`

已经有：

```ts
export function hasPermissionScope(
  actorPermissions: PermissionCode[],
  targetPermissions: string[],
) {
  const actorSet = new Set(actorPermissions);

  return targetPermissions
    .filter(isPermissionCode)
    .every((code) => actorSet.has(code));
}
```

例如，操作者拥有：

```ts
[
  "role:read",
  "role:assign_users",
]
```

目标角色拥有：

```ts
[
  "user:delete",
  "role:delete",
]
```

那么 `hasPermissionScope()` 返回 `false`。

普通用户不能管理权限超出自身范围的角色。

## 6.2 角色成员管理保护

在 `src/features/roles/service.ts` 中，添加和移除角色成员之前，都要获取当前用户权限：

```ts
const access = await getAccess();
```

然后在事务中查询目标角色：

```ts
const role = await tx.role.findUniqueOrThrow({
  where: {
    id: roleId,
  },
  select: {
    id: true,
    code: true,
    permissions: {
      select: {
        permission: true,
      },
    },
  },
});
```

增加判断：

```ts
if (
  role.code === SUPER_ADMIN &&
  !access.isSuperAdmin
) {
  throw new ProtectedSuperAdminMembersError();
}

if (
  !access.isSuperAdmin &&
  !hasPermissionScope(
    access.permissions,
    role.permissions.map((item) => item.permission),
  )
) {
  throw new ProtectedRoleScopeError();
}
```

在 `src/features/roles/errors.ts` 中增加：

```ts
export class ProtectedSuperAdminMembersError extends Error {
  constructor() {
    super("不能管理超级管理员角色的成员");
    this.name = "ProtectedSuperAdminMembersError";
  }
}

export class ProtectedRoleScopeError extends Error {
  constructor() {
    super("不能管理权限超出自身范围的角色");
    this.name = "ProtectedRoleScopeError";
  }
}
```

添加和移除成员都必须执行这项检查。

对应 Action 捕获异常并返回：

```ts
if (error instanceof ProtectedSuperAdminMembersError) {
  return {
    success: false,
    message: error.message,
  };
}

if (error instanceof ProtectedRoleScopeError) {
  return {
    success: false,
    message: error.message,
  };
}
```

这样普通用户就不能通过角色成员管理，把自己或其他用户添加到超管角色。

## 6.3 分配权限不能修改超出自身范围的角色

`saveRolePermissions()` 不仅要防止普通用户授予自己没有的权限，还要防止他修改一个权限范围超出自己的角色。

在 `src/features/roles/service.ts` 中，获取当前授权信息：

```ts
const access = await getAccess();
```

在事务中读取目标角色：

```ts
const role = await tx.role.findUniqueOrThrow({
  where: {
    id: roleId,
  },
  select: {
    id: true,
    code: true,
    isSystem: true,
    permissions: {
      select: {
        permission: true,
      },
    },
  },
});
```

先保护系统角色：

```ts
if (role.isSystem) {
  throw new ProtectedSystemRolePermissionError();
}
```

再判断目标角色是否超出操作者权限范围：

```ts
if (
  !access.isSuperAdmin &&
  !hasPermissionScope(
    access.permissions,
    role.permissions.map((item) => item.permission),
  )
) {
  throw new ProtectedRoleScopeError();
}
```

最后判断新增权限是否超出操作者范围：

```ts
if (
  !access.isSuperAdmin &&
  !values.add.every((code) =>
    access.permissions.includes(code),
  )
) {
  throw new CannotGrantPermissionError();
}
```

增加异常：

```ts
export class CannotGrantPermissionError extends Error {
  constructor() {
    super("不能分配自己没有的权限");
    this.name = "CannotGrantPermissionError";
  }
}
```

这里有三个保护：

1. 系统角色不允许修改。
2. 普通用户不能修改权限超出自身范围的角色。
3. 普通用户不能给角色新增自己没有的权限。

移除权限虽然不会增加目标角色的能力，但如果目标角色本身超出操作者权限范围，仍然不允许修改。

## 6.4 用户管理也要比较权限范围

只保护超管账号还不够。

例如，一个用户拥有 `user:reset_password`，但自己只有 `role:read`。如果他可以重置另一个拥有 `user:delete`、`role:delete` 权限的普通账号，就可能通过重置密码接管更高权限的账号。

因此，将原来的 `assertCanManageSuperAdminUser()` 替换为：

```ts
async function assertCanManageUser(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const access = await getAccess();

  if (access.isSuperAdmin) {
    return;
  }

  const rows = await tx.userRole.findMany({
    where: {
      userId,
    },
    select: {
      role: {
        select: {
          code: true,
          permissions: {
            select: {
              permission: true,
            },
          },
        },
      },
    },
  });

  const isSuper = rows.some(
    (item) => item.role.code === SUPER_ADMIN,
  );

  const codes = rows.flatMap(
    (item) =>
      item.role.permissions.map(
        (permission) => permission.permission,
      ),
  );

  if (
    isSuper ||
    !hasPermissionScope(access.permissions, codes)
  ) {
    throw new ProtectedUserScopeError();
  }
}
```

在 `src/features/users/service.ts` 中增加异常：

```ts
export class ProtectedUserScopeError extends Error {
  constructor() {
    super("不能操作权限超出自身范围的用户");
    this.name = "ProtectedUserScopeError";
  }
}
```

在以下 Service 中，查询目标用户后、执行修改之前调用：

```ts
await assertCanManageUser(tx, userId);
```

需要覆盖：

- `updateUser`
- `deleteUser`
- `resetUserPassword`
- `changeUserStatus`

注意：如果用户没有任何角色，那么 `codes` 是空数组，`hasPermissionScope()` 会返回 `true`。这意味着普通管理员可以管理没有权限的普通账号，但不能操作拥有更高权限的账号。

对应 Action 捕获 `ProtectedUserScopeError`：

```ts
if (error instanceof ProtectedUserScopeError) {
  return {
    success: false,
    message: error.message,
  };
}
```

## 6.5 保护最后一个启用的超级管理员

系统还必须保证至少存在一个启用的超级管理员。

这个规则不仅适用于移除角色成员，也适用于禁用和删除用户。

在 `src/features/roles/service.ts` 中，增加一个事务内检查函数：

```ts
async function assertNotLastActiveSuperAdmin(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const membership = await tx.userRole.findFirst({
    where: {
      userId,
      role: {
        code: SUPER_ADMIN,
      },
    },
    select: {
      userId: true,
    },
  });

  if (!membership) {
    return;
  }

  const activeCount = await tx.userRole.count({
    where: {
      role: {
        code: SUPER_ADMIN,
      },
      user: {
        is: {
          status: "active",
        },
      },
    },
  });

  if (activeCount <= 1) {
    throw new LastSuperAdminMemberError();
  }
}
```

增加异常：

```ts
export class LastSuperAdminMemberError extends Error {
  constructor() {
    super("不能移除、禁用或删除最后一名启用的超级管理员");
    this.name = "LastSuperAdminMemberError";
  }
}
```

### 在移除角色成员时调用

在 `removeRoleMember()` 中：

```ts
if (role.code === SUPER_ADMIN) {
  await assertNotLastActiveSuperAdmin(tx, userId);
}
```

放在真正删除 `UserRole` 记录之前。

### 在禁用用户时调用

在 `changeUserStatus()` 中：

```ts
if (status !== "active") {
  await assertNotLastActiveSuperAdmin(tx, userId);
}
```

放在修改用户状态之前。

### 在删除用户时调用

在 `deleteUser()` 中：

```ts
await assertNotLastActiveSuperAdmin(tx, userId);
```

放在删除用户之前。

这样，最后一个启用的超管就不会被移除、禁用或删除。

### 使用 Serializable 事务保护并发

只检查数量还不够。

例如，两个管理员同时操作两名超管账号，都可能在事务中读到当前有两名启用成员，然后各自删除一名，最终导致没有超管。

因此，涉及超管成员移除、用户禁用和用户删除的事务，统一使用 Serializable 隔离级别。

项目使用 Prisma 时，事务结构如下：

```ts
await prisma.$transaction(
  async (tx) => {
    // 查询目标用户或角色
    // assertNotLastActiveSuperAdmin(tx, userId)
    // 执行移除、禁用或删除
  },
  {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  },
);
```

注意：Serializable 事务可能在并发冲突时返回 Prisma 的事务冲突错误（常见为 `P2034`）。应在对应 Service 或 Action 中按项目现有数据库异常处理方式返回可重试提示，不能把冲突当作操作成功。

如果项目已经有事务封装，优先在原有事务上增加隔离级别，不要为了这项保护重写整个 Service。

# 七、移除邮箱白名单

现在数据库迁移已经完成，权限计算、页面、Action 和 Service 也已经接入新的授权机制。

这时才可以移除旧的邮箱白名单。

全局搜索：

```bash
rg "requireAdmin|isAdmin|ADMIN_EMAILS" src prisma
```

逐个检查剩余引用。

重点检查：

- `src/features/auth/session.ts`
- `src/features/roles/service.ts`
- `src/features/roles/actions.ts`
- `src/features/users/service.ts`
- `src/features/users/actions.ts`
- `prisma/seed.ts`

所有业务授权都迁移完成后，才删除旧的 `isAdmin()` 和 `requireAdmin()`，并从运行环境中移除 `ADMIN_EMAILS`。

注意：Seed 中的迁移逻辑需要保留一段时间，直到确认所有部署环境都已经完成管理员角色绑定。不要在数据库尚未迁移的环境中提前删除迁移依据。

# 八、完整验证

## 8.1 创建测试角色

在角色管理中创建：

```text
角色名称：只读角色
角色编码：readonly
```

给这个角色分配：

```text
role:read
```

其他权限全部不选。

然后把一个普通启用账号加入这个角色。

## 8.2 验证菜单和按钮

使用普通账号登录。

预期结果：

- 可以看到角色管理。
- 看不到用户管理。
- 可以进入角色管理。
- 看不到新增角色按钮。
- 看不到修改、删除、分配成员、分配权限等无权限操作入口。

## 8.3 验证直接访问页面

在地址栏输入：

```text
/admin/users
```

预期结果：跳转到 `/forbidden`。

再分别访问：

```text
/admin/roles/[roleId]/users
/admin/roles/[roleId]/permissions
```

没有对应权限时，也应该被拦截。

## 8.4 验证 Action 权限

不必要求读者手动构造 Server Action 请求。

可以使用一个更容易复现的测试方法：

1. 使用超级管理员登录。
2. 打开角色管理页面，进入新增角色弹窗。
3. 保持弹窗打开。
4. 在另一个管理员会话中，撤销当前账号的 `role:create` 权限。
5. 回到原来的会话，填写表单并提交。

预期结果：

```text
无权执行此操作
```

这一步验证的是服务端实时权限检查，而不是按钮是否隐藏。

如果当前权限数据已经通过布局传入客户端，原页面可能仍然显示新增按钮，这是正常的：客户端展示的数据不会自动刷新。但真正提交时，Action 和 Service 会重新检查服务端权限，因此操作仍然会被拒绝。

## 8.5 验证权限范围保护

测试以下场景：

| 测试场景 | 预期结果 |
|---|---|
| 普通用户给自己添加 `super_admin` | 拒绝 |
| 普通用户修改超管角色成员 | 拒绝 |
| 普通用户管理权限超出自身范围的角色 | 拒绝 |
| 普通用户给角色分配自己没有的权限 | 拒绝 |
| 普通用户修改高权限用户 | 拒绝 |
| 普通用户删除高权限用户 | 拒绝 |
| 普通用户重置高权限用户密码 | 拒绝 |
| 普通用户禁用高权限用户 | 拒绝 |
| 移除最后一个启用的超管 | 拒绝 |
| 禁用最后一个启用的超管 | 拒绝 |
| 删除最后一个启用的超管 | 拒绝 |
| 超管访问所有已有权限功能 | 允许 |

最后再用超级管理员账号完整走一遍用户管理和角色管理，确认原有功能没有因为授权机制切换而失效。

# 本篇总结

到这里，我们终于把之前几篇教程设计的角色和权限关系真正用起来了。

整个权限体系分成四个层次：

**第一层：权限定义**

`features/permissions/constants.ts`

集中定义系统有哪些权限，TypeScript 类型从权限清单推导。

**第二层：权限计算**

`features/permissions/access.ts`

根据当前用户的角色和角色权限，统一计算有效权限。

**第三层：权限展示**

`PermissionProvider` 和 `useCan()`

菜单、按钮根据当前用户权限控制显示。

**第四层：服务端授权**

`requirePermission()`、`can()` 和 `assertPermission()`

页面、查询函数、Action 和 Service 在服务端检查权限，Service 进一步保护业务操作和数据范围。

最后还要记住一个原则：

**功能权限决定能不能做，数据范围决定能对谁做，特权对象保护决定哪些对象不能被普通管理员操作。**

只检查 `role:assign_users`，却不限制能把用户添加到哪个角色，就可能让普通管理员获得超级管理员身份。

只检查 `user:reset_password`，却不比较目标用户的权限范围，也可能让普通管理员接管更高权限的账号。

因此，一套真正可用于企业后台的 RBAC 授权机制，不只是给角色勾选权限，而是要把权限检查贯穿到整个服务端业务链路中。