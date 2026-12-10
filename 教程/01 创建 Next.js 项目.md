@[TOC](目录)

这套教程不从抽象的技术概念开始，而是围绕一个真实项目逐步学习。

我们最终要开发一套英语教学管理平台，包含用户管理、角色权限、客户管理、客户跟进、代理转化、学员管理和教师管理等功能。

这一次，我们不再依赖 CloudBase，而是使用 Next.js、Prisma 和 PostgreSQL 搭建自己的全栈应用。

本篇先不开发业务功能，只完成一件事：

**创建 Next.js 项目，让它在自己的电脑上成功运行。**

# 一、本篇要实现什么

完成本篇后，我们将拥有一个可以在本地运行的 Next.js 项目。

本篇使用的技术：

| 技术 | 作用 |
|---|---|
| Node.js | 提供 JavaScript 运行环境 |
| pnpm | 管理项目依赖 |
| Next.js | 应用开发框架 |
| React | 构建页面和交互界面 |
| TypeScript | 为 JavaScript 增加类型检查 |

先说明一点：Next.js 本身就是一个全栈框架。后续我们会在同一个项目中开发页面、服务端逻辑和数据访问，不需要再单独创建一个后端项目。

# 二、准备开发环境

在创建项目之前，需要准备两个工具：Node.js 和 pnpm。

## 1. 安装 Node.js

Node.js 是 JavaScript 的运行环境。

JavaScript 最初主要运行在浏览器中，而 Node.js 让 JavaScript 也可以在电脑和服务器上运行。

Next.js 的开发工具需要 Node.js 提供运行环境。

打开 Node.js 官网：

https://nodejs.org/

![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/273ef16b25a847f4ade70057d44c65a9.png)


下载并安装 LTS（长期支持）版本。

安装完成后，打开 Windows 终端，输入：

```bash
node -v
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/c84edeaefd8946738a8c3da59dc47e70.png)

如果安装成功，会看到类似下面的版本号：

```text
v22.x.x
```

再输入：

```bash
npm -v
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/4bf01a8b97f54cd6bc6a83c408fc0e79.png)

如果也能输出版本号，就说明 Node.js 和 npm 已经安装成功。

注意：当前 Next.js 要求 Node.js 最低版本为 20.9。建议直接安装较新的 LTS 版本，避免后续开发出现版本兼容问题。

## 2. 安装 pnpm

开发一个 Next.js 项目，需要使用很多已经编写好的程序，例如 React、Next.js 和各种 UI 组件。

这些程序称为依赖包。

包管理工具负责下载、安装和管理这些依赖。

本教程统一使用 pnpm。

在终端执行：

```bash
npm install -g pnpm
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/4d6716ee5d054e92b3f87c13a99257fc.png)

安装完成后，验证：

```bash
pnpm -v
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/4fa389cb7afc42d7befa318a0ae32030.png)

能够看到版本号，就说明安装成功。

这里先认识三个概念：

- Node.js：JavaScript 的运行环境。
- npm：Node.js 自带的包管理工具。
- pnpm：我们这套教程选择使用的包管理工具。

后续所有项目依赖都统一使用 pnpm 管理，不要在同一个项目里混用 npm 和 pnpm。

# 三、创建 Next.js 项目

环境准备完成后，我们开始创建项目。

首先，在电脑上准备一个专门存放项目的目录。

例如：

```text
D:\projects
```

打开终端，执行：

```bash
mkdir D:\projects
cd /d D:\projects
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/5f0195fb839146039f641ab5db63faa1.png)

然后执行下面的命令：

```bash
pnpm create next-app@latest english-teaching-platform --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-pnpm
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/7ed7c381717b4ca28c89cebf1ab24d97.png)

这条命令看起来比较长，我们拆开理解：

| 命令参数 | 含义 |
|---|---|
| `pnpm create` | 使用 pnpm 执行项目创建工具 |
| `next-app@latest` | 使用最新版 Next.js 项目创建工具 |
| `english-teaching-platform` | 新项目的目录名称 |
| `--ts` | 使用 TypeScript |
| `--eslint` | 配置代码检查工具 |
| `--tailwind` | 配置 Tailwind CSS |
| `--app` | 使用 App Router 路由体系 |
| `--src-dir` | 将业务代码放在 src 目录 |
| `--import-alias "@/*"` | 配置代码导入别名 |
| `--use-pnpm` | 使用 pnpm 安装依赖 |

为什么要提前确定这些配置？

**TypeScript**

后续项目会涉及用户、角色、权限、客户等多种业务数据。TypeScript 可以帮助我们明确数据结构，减少代码错误。

**ESLint**

它是代码检查工具，可以帮助发现一些不规范或有问题的代码。

**Tailwind CSS**

后续我们会使用它编写页面样式，不需要每个页面都单独维护大量 CSS。

**App Router**

这是 Next.js 的路由体系。后续页面、布局和服务端功能都会围绕它展开。

**src 目录**

我们把业务代码集中放在 src 目录中，让项目根目录保持整洁。

**import alias**

它可以让我们使用 `@/` 引用项目代码，而不必写很多层相对路径。

执行命令后，创建工具会自动生成项目文件并安装依赖。

等待执行完成即可。

## 四、启动项目

项目创建完成后，进入项目目录：

```bash
cd english-teaching-platform
```

执行：

```bash
pnpm dev
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/8bacabfe8a0042b5991aab3dfe22a0db.png)

如果一切正常，终端会显示类似信息：

```text
▲ Next.js

- Local: http://localhost:3000

✓ Ready
```

这里的 `localhost:3000` 就是本地开发地址。

打开浏览器，访问：

http://localhost:3000

![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/5d3a9892c2fb4fc891f9cb73c614bae5.png)


你会看到 Next.js 自动生成的默认欢迎页面。

如果能够正常看到页面，说明：

1. Node.js 环境正常。
2. pnpm 能够正常安装和管理依赖。
3. Next.js 项目创建成功。
4. 本地开发服务器已经启动。

**本篇到这里就完成了。**

注意：`pnpm dev` 启动的是开发服务器。只要终端窗口保持运行，项目就可以访问。关闭终端或者按 `Ctrl + C`，开发服务器就会停止。

# 五、认识一下刚刚创建的项目

我们先不急着修改代码，简单看一下项目目录。

```text
english-teaching-platform/
├── public/
├── src/
│   └── app/
│       ├── favicon.ico
│       ├── globals.css
│       ├── layout.tsx
│       └── page.tsx
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
└── ...
```
![在这里插入图片描述](https://i-blog.csdnimg.cn/direct/59fce90f32854806bf66e3e3973b358f.png)

先认识几个文件：

| 文件或目录 | 作用 |
|---|---|
| `public` | 存放图片、图标等静态资源 |
| `src/app` | 存放页面和路由相关代码 |
| `page.tsx` | 当前首页的页面代码 |
| `layout.tsx` | 页面共用的布局 |
| `globals.css` | 全局样式 |
| `package.json` | 项目依赖和运行命令 |
| `pnpm-lock.yaml` | 锁定依赖版本 |
| `tsconfig.json` | TypeScript 配置 |

这些文件具体如何工作，我们在下一篇逐个讲解。

现在只需要知道：项目已经创建完成，后续所有功能都会在这个项目里逐步增加。

# 六、常见问题

**1. 输入 node -v 提示找不到命令**

说明 Node.js 没有正确安装，或者系统环境变量还没有生效。重新打开终端，仍然不行就检查 Node.js 安装情况。

**2. pnpm create 命令执行失败**

先检查 pnpm 是否安装成功：

```bash
pnpm -v
```

如果没有版本号，重新安装：

```bash
npm install -g pnpm
```

**3. 浏览器无法访问 localhost:3000**

检查终端中的开发服务器是否仍在运行。如果提示 3000 端口被占用，Next.js 通常会尝试使用其他端口，按照终端显示的地址访问即可。

**4. 创建项目时下载依赖很慢**

这通常与网络环境有关。可以检查网络连接，等待依赖安装完成，不要在安装过程中随意关闭终端。

# 本篇小结

本篇我们完成了英语教学平台的第一步：创建 Next.js 项目，并在本地成功运行。

我们认识了 Node.js、pnpm 和 Next.js，也初步了解了项目目录。

接下来，我们将深入项目内部，逐步理解每个文件的作用。

**下一篇：认识 Next.js 项目目录——每个文件分别负责什么？**