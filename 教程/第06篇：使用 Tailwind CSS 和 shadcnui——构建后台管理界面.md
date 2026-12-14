@[TOC](目录)

# 一、本篇目标

前面几篇教程，我们已经掌握了 Next.js 项目结构、页面路由、React 组件、状态和事件。

但是目前的页面还是比较简陋的，基本上只有标题、文字和按钮。

真正的后台管理系统通常包含：

- 页面布局
- 导航菜单
- 按钮
- 卡片
- 输入框
- 表格
- 弹窗

如果每个界面都从头编写 HTML 和 CSS，不仅效率低，而且很难保证整个系统的视觉风格一致。

本篇我们学习两个工具：

1. Tailwind CSS：通过工具类快速编写页面样式。
2. shadcn/ui：使用现成的 UI 组件构建界面。

最终实现一个简单的英语教学平台首页。

# 二、认识 Tailwind CSS

## 1. 什么是 CSS？

CSS 是用于控制网页外观的样式语言。

例如，我们想让一个标题显示为蓝色、字体变大，可以这样写：

```css
.title {
  color: blue;
  font-size: 24px;
  font-weight: bold;
}
```

然后在 HTML 中使用：

```html
<h1 class="title">英语教学平台</h1>
```

浏览器就会按照 CSS 规则展示标题。

## 2. 什么是 Tailwind CSS？

Tailwind CSS 是一种实用优先的 CSS 框架。

它把常用的 CSS 样式封装成了一个个工具类。

例如：

| Tailwind 类名 | 对应效果 |
| --- | --- |
| `text-blue-600` | 蓝色文字 |
| `text-xl` | 较大的文字 |
| `font-bold` | 粗体 |
| `bg-white` | 白色背景 |
| `p-4` | 内边距 |
| `m-4` | 外边距 |
| `rounded-lg` | 圆角 |
| `shadow` | 阴影 |
| `flex` | 弹性布局 |
| `items-center` | 垂直方向居中对齐 |
| `justify-between` | 两端对齐 |

以前需要编写 CSS 文件，现在可以直接把这些类名写在 JSX 的 `className` 属性中。

例如：

```tsx
export default function Home() {
  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="text-2xl font-bold text-blue-600">
        英语教学平台
      </h1>

      <p className="mt-2 text-gray-500">
        欢迎使用英语教学管理系统
      </p>
    </div>
  );
}
```

这里的 `className` 就是 React 中设置 CSS 类名的属性。

注意：HTML 使用 `class`，而 JSX 使用 `className`。

## 3. Tailwind CSS 的几个常用概念

先掌握下面几个概念，后续开发后台界面时会反复使用。

**间距**

Tailwind 使用数字表示间距大小。

```tsx
<div className="p-4">
  内容
</div>
```

`p-4` 表示四周内边距。

```tsx
<div className="mt-4 mb-2">
  内容
</div>
```

- `mt-4`：上边距。
- `mb-2`：下边距。

**颜色**

```tsx
<div className="bg-blue-500 text-white">
  蓝色背景、白色文字
</div>
```

**布局**

```tsx
<div className="flex items-center justify-between">
  <span>英语教学平台</span>
  <button>退出登录</button>
</div>
```

这里：

- `flex`：使用弹性布局。
- `items-center`：垂直方向居中。
- `justify-between`：两端对齐。

**响应式样式**

Tailwind 还可以根据屏幕宽度设置不同样式。

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  <div>模块一</div>
  <div>模块二</div>
  <div>模块三</div>
</div>
```

表示：

- 默认情况下显示一列。
- 屏幕达到 `md` 断点后显示两列。
- 屏幕达到 `lg` 断点后显示三列。

本篇先掌握这些常用规则，不需要记住全部 Tailwind 类名。实际开发时可以查阅官方文档。

官方文档：

https://tailwindcss.com/docs

# 三、认识 shadcn/ui

## 1. 为什么需要 UI 组件库？

Tailwind CSS 解决了样式问题，但我们仍然需要自己编写按钮、输入框、卡片、弹窗等组件。

例如，一个按钮可能需要考虑：

- 不同颜色
- 不同尺寸
- 鼠标悬停效果
- 禁用状态
- 键盘操作
- 无障碍访问

这些细节如果全部自己实现，会占用大量时间。

因此，我们需要 UI 组件库。

## 2. shadcn/ui 是什么？

shadcn/ui 是一套基于 React、Tailwind CSS 等技术构建的组件集合。

它提供了按钮、输入框、对话框、下拉菜单、表格等常见组件。

它与传统组件库有一个重要区别：

**shadcn/ui 不是简单地安装一个依赖包，然后直接调用所有组件。它通过命令把组件源码添加到我们的项目中。**

这意味着：

- 组件代码属于自己的项目。
- 可以直接阅读和修改组件源码。
- 可以根据业务需要调整组件。
- 不必完全依赖某个组件库的封装。

对于需要长期维护的企业管理系统，这种方式比较灵活。

官方文档：

https://ui.shadcn.com/

# 四、在项目中初始化 shadcn/ui

我们已经在创建 Next.js 项目时安装了 Tailwind CSS，因此不需要重新安装 Tailwind。

现在初始化 shadcn/ui。

## 1. 执行初始化命令

在项目根目录执行：

```bash
pnpm dlx shadcn@latest init
```

命令执行后，根据交互提示确认配置。

如果提示选择样式、基础组件库等选项，按照当前项目的默认推荐配置即可。

注意：shadcn/ui 的配置选项可能随版本变化，不要机械地照搬旧版本截图。

## 2. 检查配置文件

初始化完成后，项目会生成或调整相关配置。

其中比较重要的是：

- `components.json`：shadcn/ui 的组件配置文件。
- `src/components/ui`：后续添加的 UI 组件目录。
- `src/lib/utils.ts`：组件中使用的通用工具函数。

我们重点认识 `src/components/ui`。

后续通过 shadcn 命令添加的组件源码，通常都会放在这个目录下。

## 3. 添加按钮组件

执行：

```bash
pnpm dlx shadcn@latest add button
```

执行完成后，检查项目：

`src/components/ui/button.tsx`

这个文件就是按钮组件的源码。

我们不需要自己从零实现按钮，而是可以直接使用它。

# 五、使用 shadcn/ui 创建页面

现在开始动手。

我们创建一个简单的后台首页，包含：

- 页面标题
- 欢迎信息
- 三个数据卡片
- 一个操作按钮

## 1. 修改首页代码

打开：

`src/app/page.tsx`

替换为以下完整代码：

```tsx
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              英语教学平台
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              欢迎使用英语教学管理系统
            </p>
          </div>

          <Button>进入用户管理</Button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">学员总数</p>
            <p className="mt-3 text-3xl font-bold">128</p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">教师总数</p>
            <p className="mt-3 text-3xl font-bold">26</p>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">今日课程</p>
            <p className="mt-3 text-3xl font-bold">18</p>
          </div>
        </div>
      </div>
    </main>
  );
}
```

## 2. 理解页面结构

这段代码主要由三部分组成。

**第一部分：页面容器**

```tsx
<main className="min-h-screen bg-gray-50 p-8">
```

- `min-h-screen`：最小高度占满屏幕。
- `bg-gray-50`：浅灰色背景。
- `p-8`：设置内边距。

**第二部分：页面标题**

```tsx
<div className="mb-8 flex items-center justify-between">
```

使用 Flex 布局，让标题和按钮分别位于左右两侧。

**第三部分：数据卡片**

```tsx
<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
```

使用 Grid 网格布局。

默认显示一列，在中等及以上屏幕显示三列。

每个卡片使用：

```tsx
<div className="rounded-xl border bg-white p-6 shadow-sm">
```

设置圆角、边框、白色背景、内边距和轻微阴影。

最后：

```tsx
<Button>进入用户管理</Button>
```

这是我们刚刚通过 shadcn/ui 添加的按钮组件。

它不是浏览器原生的 `button`，而是项目中的一个 React 组件。

# 六、运行验证

在项目根目录执行：

```bash
pnpm dev
```

打开：

`http://localhost:3000`

![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/e00d65bef75d4826824a9812a94fae23.png)


检查页面是否正常显示：

1. 页面背景是否为浅灰色。
2. 标题和按钮是否分别位于左右两侧。
3. 三个数据卡片是否横向排列。
4. 浏览器窗口变窄时，卡片是否自动变为纵向排列。
5. 按钮是否正常显示。

如果这些效果都正常，说明我们已经成功使用 Tailwind CSS 和 shadcn/ui 构建了一个基础页面。

# 七、本篇小结

本篇学习了两个重要工具：

| 工具 | 主要作用 |
| --- | --- |
| Tailwind CSS | 编写页面布局和样式 |
| shadcn/ui | 提供可复用的 UI 组件源码 |

两者并不是相互替代的关系。

Tailwind CSS 负责样式，shadcn/ui 负责提供已经封装好的组件。

后续开发时，我们可以直接使用 shadcn/ui 提供的按钮、输入框、弹窗、下拉菜单等组件，再通过 Tailwind CSS 调整页面布局。

本篇还没有真正搭建后台管理框架。现在的页面只是一个独立的首页。

下一篇，我们将把这些基础知识组合起来，正式创建英语教学平台的后台管理布局。

# 下一篇预告

第07篇：搭建后台管理框架——实现左侧导航、顶部栏和内容区域。

我们将使用 shadcn/ui 的 Sidebar 组件，搭建一个可以承载用户管理、角色管理、客户管理等业务模块的后台框架。