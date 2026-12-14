@[TOC](目录)

上一篇，我们学习了 Next.js 的路由机制，创建了首页、用户管理、角色管理和客户管理页面。

现在有一个新问题：

假设我们的用户管理页面越来越复杂，里面有页面标题、搜索框、数据表格、操作按钮。如果所有代码都写在一个 `page.tsx` 文件里，会发生什么？

代码会越来越长，修改起来也越来越困难。

React 提供了一种解决方式：**组件化开发。**

本篇我们通过实际操作，把一个页面拆分成多个组件，理解组件、Props 和组件复用。

# 一、什么是组件？

先看一个实际场景。

我们的英语教学平台会有很多管理页面：

- 用户管理
- 角色管理
- 客户管理
- 学员管理
- 教师管理

这些页面虽然展示的数据不同，但页面结构可能非常相似。

例如，每个页面都有：

- 页面标题
- 页面描述
- 新增按钮
- 数据列表

如果每个页面都重新写一遍这些内容，就会产生大量重复代码。

我们能不能把这些重复的内容单独提取出来，后续直接使用？

这就是组件的作用。

**组件就是可以独立定义、重复使用的页面组成部分。**

例如，一个按钮可以是组件，一个搜索框可以是组件，一个完整的数据表格也可以是组件。

React 使用函数来定义组件。

# 二、创建第一个 React 组件

我们先创建一个简单的页面标题组件。

## 1. 创建 components 目录

在项目的 `src` 目录下，新建一个文件夹：

```text
src/components/
```

再在里面创建：

```text
src/components/PageHeader.tsx
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/823d1568efdb45a791499c2e6afc536b.png)

这里先约定：`components` 目录用于存放可以在多个页面中使用的组件。

## 2. 编写组件代码

打开 `PageHeader.tsx`，输入：

```tsx
type PageHeaderProps = {
  title: string;
  description: string;
};

export default function PageHeader({
  title,
  description,
}: PageHeaderProps) {
  return (
    <div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
```

我们逐步理解这段代码。

首先：

```tsx
type PageHeaderProps = {
  title: string;
  description: string;
};
```

这里使用 TypeScript 的 `type` 定义了一个类型。

这个类型描述了组件需要接收什么数据。

- `title`：标题，类型是字符串。
- `description`：描述，类型也是字符串。

这里的 `string` 表示字符串类型，例如：

```tsx
"用户管理"
"管理平台中的所有用户"
```

再看组件定义：

```tsx
export default function PageHeader({
  title,
  description,
}: PageHeaderProps) {
```

这里定义了一个名为 `PageHeader` 的函数。

它接收一个参数，这个参数的类型是 `PageHeaderProps`。

注意：

```tsx
{
  title,
  description,
}
```

这是 JavaScript 的解构赋值语法。

它的作用是从传入的对象中取出 `title` 和 `description` 两个属性。

最后看：

```tsx
return (
  <div>
    <h1>{title}</h1>
    <p>{description}</p>
  </div>
);
```

组件根据传入的数据，返回对应的页面结构。

例如传入：

```tsx
{
  title: "用户管理",
  description: "管理平台中的所有用户"
}
```

页面就会显示对应的标题和描述。

# 三、在页面中使用组件

组件创建完成后，怎么在页面中使用它？

打开：

```text
src/app/users/page.tsx
```

将之前的代码替换为：

```tsx
import PageHeader from "@/components/PageHeader";

export default function UsersPage() {
  return (
    <div>
      <PageHeader
        title="用户管理"
        description="管理平台中的所有用户"
      />
    </div>
  );
}
```

这里有两个重要知识点。

## 1. import：导入组件

```tsx
import PageHeader from "@/components/PageHeader";
```

表示从 `src/components/PageHeader.tsx` 文件中导入 `PageHeader` 组件。

这里的 `@/` 是上一篇介绍过的路径别名，指向 `src` 目录。

## 2. 使用组件并传入数据

```tsx
<PageHeader
  title="用户管理"
  description="管理平台中的所有用户"
/>
```

这里看起来像 HTML 标签。

实际上，这是在 JSX 中使用 React 组件。

`title` 和 `description` 就是传给组件的属性，也称为 Props。

我们可以把它理解为：

```text
UsersPage
   │
   │ 传入 title 和 description
   ↓
PageHeader
   │
   │ 根据传入的数据生成页面内容
   ↓
展示标题和描述
```

保存文件，访问：

```text
http://localhost:3000/users
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/82fb40d27c6d4cbea11849bfbd3f62c5.png)

你应该能看到用户管理页面的标题和描述。

# 四、组件复用：一个组件可以在多个页面中使用

组件最重要的价值之一，就是复用。

现在我们已经有了用户管理页面，再打开角色管理页面：

```text
src/app/roles/page.tsx
```

修改为：

```tsx
import PageHeader from "@/components/PageHeader";

export default function RolesPage() {
  return (
    <div>
      <PageHeader
        title="角色管理"
        description="管理系统中的用户角色"
      />
    </div>
  );
}
```

再打开客户管理页面：

```text
src/app/customers/page.tsx
```

修改为：

```tsx
import PageHeader from "@/components/PageHeader";

export default function CustomersPage() {
  return (
    <div>
      <PageHeader
        title="客户管理"
        description="管理平台中的客户信息"
      />
    </div>
  );
}
```

现在三个页面都使用了同一个 `PageHeader` 组件。

但每个页面展示的内容不同。

| 页面 | title | description |
|---|---|---|
| 用户管理 | 用户管理 | 管理平台中的所有用户 |
| 角色管理 | 角色管理 | 管理系统中的用户角色 |
| 客户管理 | 客户管理 | 管理平台中的客户信息 |

如果以后想统一调整页面标题的样式，只需要修改 `PageHeader.tsx`，三个页面就会同时生效。

这就是组件复用。

# 五、再理解一个概念：组件的嵌套

实际项目中，一个页面通常由多个组件组合而成。

例如用户管理页面：

```text
UsersPage
│
├── PageHeader
│
├── SearchForm
│
└── UserTable
```

这里：

- `UsersPage` 是整个页面组件。
- `PageHeader` 是页面标题组件。
- `SearchForm` 是搜索表单组件。
- `UserTable` 是用户数据表格组件。

一个组件可以包含其他组件，这就是组件嵌套。

我们再通过一个简单例子理解。

创建文件：

```text
src/components/WelcomeCard.tsx
```

输入：

```tsx
type WelcomeCardProps = {
  name: string;
};

export default function WelcomeCard({
  name,
}: WelcomeCardProps) {
  return (
    <div>
      <h2>欢迎回来，{name}</h2>
      <p>欢迎使用英语教学平台</p>
    </div>
  );
}
```

然后修改首页：

```text
src/app/page.tsx
```

完整代码：

```tsx
import WelcomeCard from "@/components/WelcomeCard";

export default function Home() {
  return (
    <div>
      <WelcomeCard name="管理员" />
    </div>
  );
}
```

这里 `Home` 组件中使用了 `WelcomeCard`。

也就是说，页面组件可以组合其他组件，形成完整的页面。

后续我们会不断使用这种方式开发管理后台。

# 六、为什么要把组件单独放到文件中？

你可能会问：

既然组件就是一个函数，为什么还要单独创建文件？

实际上，一个简单组件完全可以直接写在页面文件中。

但是随着项目规模增长，把组件单独放到文件中会有很多好处：

1. 页面代码更加简洁。
2. 组件可以在不同页面中重复使用。
3. 每个组件职责更加明确。
4. 修改某个组件时，不容易影响其他功能。
5. 更方便多人协作和 AI 辅助开发。

我们后续会逐渐形成这样的目录结构：

```text
src/
├── app/
│   ├── users/
│   │   └── page.tsx
│   ├── roles/
│   │   └── page.tsx
│   └── customers/
│       └── page.tsx
│
└── components/
    ├── PageHeader.tsx
    └── WelcomeCard.tsx
```

注意：并不是所有组件都必须放在全局 `components` 目录。

只在某个业务模块内部使用的组件，后续可以放在对应模块中。

我们会在项目功能逐渐丰富时，再明确这套目录约定。

# 本篇小结

本篇我们学习了 React 组件的基本概念，并通过实际操作完成了两个组件：

- `PageHeader`：页面标题组件。
- `WelcomeCard`：欢迎卡片组件。

需要掌握的知识点：

| 知识点 | 作用 |
|---|---|
| 函数组件 | 使用函数定义页面组成部分 |
| `export default` | 导出组件 |
| `import` | 导入其他组件 |
| Props | 向组件传递数据 |
| `type` | 定义组件接收的数据类型 |
| 组件复用 | 一个组件可以在多个页面中使用 |

现在我们已经知道如何拆分页面，但组件目前只能接收固定的属性，页面还没有真正的交互能力。

下一篇，我们将继续学习 React 的状态管理：

**第05篇：React 状态和事件——让页面具备交互能力。**