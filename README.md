# interview-01

基于 [Next.js](https://nextjs.org)（App Router）与 **React + TypeScript** 的前端项目，首页提供**四则运算计算器**组件，支持键盘输入。

## 技术栈

| 类别     | 说明 |
|----------|------|
| 框架     | Next.js 16、React 19 |
| 语言     | TypeScript |
| 样式     | Tailwind CSS 4 |
| 组件形态 | 函数组件 + Hooks（`useState` / `useCallback` / `useMemo`） |

## 环境要求

- **Node.js**：建议 **20.x** 或更高（与 `@types/node` 一致即可）
- 包管理器：任选 `npm` / `pnpm` / `yarn` / `bun`

## 安装与运行

### 1. 安装依赖

```bash
npm install
```

### 2. 本地开发

```bash
npm run dev
```

浏览器访问：[http://localhost:3000](http://localhost:3000)。修改 `src/` 下代码会热更新。

### 3. 生产构建与启动

```bash
npm run build
npm run start
```

默认生产服务仍为 [http://localhost:3000](http://localhost:3000)（端口被占用时 Next 会提示实际端口）。

### 4. 代码检查

```bash
npm run lint
```

## 计算器使用说明

入口为首页 `src/app/page.tsx`，核心组件为 `src/components/Calculator.tsx`。

### 界面布局

- 顶部为**显示屏**（白底、右对齐），显示当前输入或运算结果。
- 下方为 **4×5** 按钮网格：`=` 占据右侧**两行**，数字 `0` 占据底部**两列**，与常见实体计算器布局一致。

### 按键功能

| 按键 | 作用 |
|------|------|
| `0`–`9` | 输入数字；在按下运算符或 `=` 之后，下一次数字会**替换**当前屏显（新一段输入）。 |
| `.` | 小数点；同一段数字内仅允许**一个**小数点。 |
| `+` `-` `×` `÷` | 加减乘除；支持**连续运算**（例如先输入 `1+2`，再按 `×` 会先得到 `3` 再等待下一个操作数）。 |
| `=` | 用当前左操作数、运算符与屏显上的数计算结果；除数为 `0` 时显示 **错误**。 |
| `C` | 清空：重置所有内部状态，屏显为 `0`。 |
| `DEL` | 删除屏显上**最后一个字符**；在「刚按完运算符、等待新数」的状态下通常不改变屏显。 |

### 键盘快捷键

在页面焦点**不在**`input`/`textarea`/`select`或可编辑区域时，以下按键会映射到与按钮相同的逻辑（未按`Ctrl`/`Meta`/`Alt`时生效）：

| 按键 | 作用 |
|------|------|
| `0`–`9`、小键盘数字 | 输入数字 |
| `.`、`NumpadDecimal` | 小数点 |
| `+`、`NumpadAdd` | 加 |
| `-`、`NumpadSubtract` | 减 |
| `*`、`NumpadMultiply` | 乘 |
| `/`、`NumpadDivide` | 除 |
| `Enter`、`NumpadEnter`、`=` | 等于 |
| `Escape` | 清空（同`C`） |
| `Backspace`、`Delete` | 退格（同`DEL`） |
| `c`/`C` | 清空（同`C`，与`Ctrl+C`等组合键不冲突） |

### 行为说明（细节）

- **错误**：除零或非法运算后屏显为「错误」；之后按数字或 `.` 会**重新开始**输入；按 `C` 也可恢复初始状态。
- **连续按运算符**：在已输入左操作数且刚选过运算符时，再按另一个运算符会**切换**待执行的运算，不会重复累加中间结果。
- 内部运算使用 `+` `-` `*` `/`，界面上的 `×` `÷` 与之对应。

## 目录结构（摘录）

```text
src/
├── app/
│   ├── layout.tsx      # 根布局
│   ├── page.tsx        # 首页（挂载计算器）
│   └── globals.css     # 全局样式
└── components/
    └── Calculator.tsx  # 计算器组件（状态、运算逻辑、全局键盘监听）
```

## 部署

可部署到 [Vercel](https://vercel.com) 等支持 Next.js 的平台：连接 Git 仓库后使用默认构建命令 `npm run build`，启动命令 `npm run start`。详见 [Next.js 部署文档](https://nextjs.org/docs/app/building-your-application/deploying)。

## 延伸阅读

- [Next.js 文档](https://nextjs.org/docs)
- [React 文档](https://react.dev)
