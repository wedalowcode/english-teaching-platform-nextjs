@[TOC](目录)

# 一、本篇目标

在前面的教程中，我们已经学会了创建 React 组件，并通过 Props 向组件传递数据。

但目前的页面还是静态的。

例如：
- 点击按钮，数字没有变化。
- 输入姓名，页面不会自动显示输入结果。
- 用户操作之后，页面无法根据操作更新内容。

本篇我们学习 React 的状态和事件，让页面具备基本的交互能力。

完成本篇后，我们将实现两个小功能：

1. 点击按钮，数字自动增加。
2. 输入姓名，页面实时显示输入的内容。

# 二、先理解两个概念

## 1. 什么是状态（State）？

在 React 中，状态可以理解为组件内部需要记住的数据。

例如：

```tsx
const [count, setCount] = useState(0);
```

这里定义了一个状态：

- `count`：当前保存的数字。
- `setCount`：用于修改数字的方法。
- `0`：状态的初始值。

当用户点击按钮时，我们调用 `setCount` 修改状态。

React 会根据新的状态重新渲染组件，页面上的数字也就随之发生变化。

需要注意：不要直接修改 `count`，而是通过 `setCount` 更新状态。

## 2. 什么是事件（Event）？

事件就是用户在页面上的操作。

常见的事件包括：

- `onClick`：点击按钮。
- `onChange`：输入框内容发生变化。
- `onSubmit`：提交表单。
- `onFocus`：输入框获得焦点。

React 允许我们给组件绑定事件，当用户执行相应操作时，调用指定的函数。

例如：

```tsx
<button onClick={handleClick}>
  点击我
</button>
```

当用户点击按钮时，React 就会执行 `handleClick` 函数。

# 三、创建一个计数器组件

现在我们动手实现第一个交互功能。

## 1. 新建组件文件

在项目中创建：

`src/components/Counter.tsx`

![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/d6450e7633f14046ad0120b270454ef6.png)

注意：这个组件需要使用 React 的 `useState`，因此我们需要在文件顶部添加 `"use client"`。

在 Next.js 中，页面和组件默认可以作为服务端组件运行。服务端组件不能直接使用 `useState` 等客户端交互能力。

`"use client"` 用来声明客户端组件，让这个组件可以使用状态和事件。

## 2. 编写完整代码

```tsx
"use client";

import { useState } from "react";

export default function Counter() {
  const [count, setCount] = useState(0);

  function handleAdd() {
    setCount(count + 1);
  }

  function handleReset() {
    setCount(0);
  }

  return (
    <div>
      <h2>计数器</h2>

      <p>当前数字：{count}</p>

      <button onClick={handleAdd}>
        增加
      </button>

      <button onClick={handleReset}>
        重置
      </button>
    </div>
  );
}
```

## 3. 理解代码

我们逐段理解。

首先：

```tsx
"use client";

import { useState } from "react";
```

`"use client"` 声明这是一个客户端组件。

`useState` 是 React 提供的 Hook，用于在组件中保存状态。

接着：

```tsx
const [count, setCount] = useState(0);
```

这行代码创建了一个状态。

`useState(0)` 表示初始值是 0。

React 返回两个内容：
- 当前状态值 `count`。
- 更新状态的方法 `setCount`。

这里使用了 JavaScript 的数组解构语法，将两个返回值分别赋给变量。

然后：

```tsx
function handleAdd() {
  setCount(count + 1);
}
```

定义了一个普通 JavaScript 函数。

每次执行时，将当前数字加 1，再通过 `setCount` 更新状态。

再看：

```tsx
<button onClick={handleAdd}>
  增加
</button>
```

这里将 `handleAdd` 绑定到按钮的点击事件。

注意，我们传递的是 `handleAdd`，而不是 `handleAdd()`。

前者表示把函数交给 React，在点击时执行；后者则是在渲染组件时立即执行函数。

最后：

```tsx
function handleReset() {
  setCount(0);
}
```

重置按钮将状态恢复为初始值。

# 四、在首页使用计数器组件

打开：

`src/app/page.tsx`

将原来的首页内容替换为：

```tsx
import Counter from "@/components/Counter";

export default function Home() {
  return (
    <main>
      <h1>英语教学平台</h1>

      <p>React 交互功能学习</p>

      <Counter />
    </main>
  );
}
```

这里没有添加 `"use client"`。

因为首页本身只负责展示内容和引用组件，不直接使用状态和事件。

真正需要交互的部分放在 `Counter` 组件中。

这就是 Next.js 中一种常见的组件组织方式：页面负责组织内容，具体的交互组件负责处理用户操作。

# 五、再实现一个输入框组件

计数器解决了按钮交互的问题。

接下来我们学习输入框。

在实际业务系统中，用户经常需要输入姓名、手机号、客户名称等信息。

## 1. 新建组件

创建：

`src/components/NameInput.tsx`

## 2. 编写完整代码

```tsx
"use client";

import { useState } from "react";

export default function NameInput() {
  const [name, setName] = useState("");

  return (
    <div>
      <h2>姓名输入</h2>

      <input
        type="text"
        value={name}
        placeholder="请输入姓名"
        onChange={(event) => setName(event.target.value)}
      />

      <p>你输入的姓名是：{name || "暂未输入"}</p>
    </div>
  );
}
```

## 3. 理解代码

首先：

```tsx
const [name, setName] = useState("");
```

创建一个字符串状态，初始值为空字符串。

然后：

```tsx
<input
  type="text"
  value={name}
  placeholder="请输入姓名"
  onChange={(event) => setName(event.target.value)}
/>
```

这里有两个重要属性。

**value={name}**

表示输入框显示的内容由 `name` 状态决定。

**onChange**

表示当用户修改输入框内容时，执行对应的函数。

其中：

```tsx
event.target.value
```

表示当前输入框中的内容。

我们通过：

```tsx
setName(event.target.value)
```

将用户输入的内容保存到状态中。

状态更新后，React 会重新渲染组件，输入框和下面的文字都会显示最新内容。

这种由 React 状态控制输入框内容的方式，叫作受控组件（Controlled Component）。

再看：

```tsx
{name || "暂未输入"}
```

这是 JavaScript 的逻辑或运算符。

当 `name` 为空字符串时，页面显示“暂未输入”；有内容时，则显示用户输入的姓名。

# 六、在首页同时使用两个组件

再次打开：

`src/app/page.tsx`

修改为：

```tsx
import Counter from "@/components/Counter";
import NameInput from "@/components/NameInput";

export default function Home() {
  return (
    <main>
      <h1>英语教学平台</h1>

      <p>React 交互功能学习</p>

      <Counter />

      <hr />

      <NameInput />
    </main>
  );
}
```

# 七、运行验证

在项目根目录执行：

```bash
pnpm dev
```

打开：

`http://localhost:3000`

![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/f834928a193f4b16a66ac4f43026860c.png)


检查以下功能：

1. 点击“增加”，数字是否每次增加 1。
2. 点击“重置”，数字是否恢复为 0。
3. 在姓名输入框中输入内容，下面的文字是否同步变化。
4. 删除输入框内容，下面是否恢复显示“暂未输入”。

如果以上功能都正常，说明我们已经掌握了 React 最基础的交互方式。

# 八、本篇小结

本篇学习了三个重要知识点：

| 知识点 | 作用 |
| --- | --- |
| useState | 在组件中保存状态 |
| 事件处理 | 响应用户的点击、输入等操作 |
| 受控组件 | 让输入框的内容由 React 状态管理 |

还需要记住一个 Next.js 的关键规则：

**默认情况下，组件是服务端组件。需要使用状态、事件等客户端交互能力时，才添加 `"use client"`。**

我们不需要把整个项目都声明为客户端组件，而是应该把交互能力放在真正需要交互的组件中。

这对后续开发很重要：页面可以继续由服务端负责数据获取和组织，局部组件负责交互。

# 下一篇预告

第06篇：使用 Tailwind CSS 和 shadcn/ui——让页面从基础 HTML 变成真正的后台管理界面。

我们将学习如何使用 Tailwind CSS 编写样式，以及如何引入 shadcn/ui 组件，为后续搭建英语教学平台的后台界面做好准备。