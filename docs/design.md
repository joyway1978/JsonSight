# JsonSight 设计文档

## 概述

JsonSight 是一个纯前端 JSON 查看与编辑工具，参考 [json.cn](https://www.json.cn/json/) 的核心功能，用 TypeScript + Tailwind CSS 构建。单次静态部署，无后端依赖。

## 用户画像

日常开发中频繁处理 JSON 的开发者（自己用为主）。场景：调试 API 返回值、查看配置文件、解析日志中的 JSON 片段、手动编辑 JSON 数据。

## MVP 功能（v1）

| 功能 | 优先级 | 说明 |
|------|--------|------|
| JSON 格式化 | P0 | 粘贴/拖入原始 JSON → 自动美化缩进 → 错误时精确定位行列号 |
| 树形视图 | P0 | 递归渲染 JSON 节点，折叠/展开嵌套结构，点击节点复制路径 |
| 搜索定位 | P0 | 全文/键名搜索，匹配节点高亮，跳转到对应位置 |

## 远期功能

| 功能 | 优先级 | 说明 |
|------|--------|------|
| TypeScript 类型生成 | P1 | 根据 JSON 结构自动生成 interface/type 定义 |
| JSONPath 查询 | P1 | 表达式查询 + 结果高亮 |
| JSON 对比差异 | P2 | 并排对比 + diff 高亮 |
| 多标签页 | P2 | 同时打开多个文件 |
| 本地历史记录 | P3 | localStorage 保存近期操作 |

## 技术选型

| 层 | 选择 | 原因 |
|----|------|------|
| 打包 | Vite | 快，TypeScript 原生支持，构建简单 |
| 语言 | TypeScript | 类型安全，JSON 操作涉及复杂结构 |
| 样式 | Tailwind CSS v4 | 原子化 CSS，深色模式支持好 |
| 编辑器 | CodeMirror 6 | 专业 JSON 编辑体验，语法高亮、错误提示、括号匹配 |
| 树形视图 | 自研递归组件 | 完全控制交互，可折叠/展开动画 |
| 搜索 | 自研 JSON 路径平铺 | 平铺所有键值对路径，键名和值全文匹配，跳转高亮 |
| 状态管理 | 事件驱动 + 手动更新 | CodeMirror UpdateListener → 解析 → 手动调树 render，零依赖 |
| 测试 | Vitest | Vite 生态原生，零配置，目标 80% 覆盖率 |
| 部署 | 纯静态 | `vite build` 产物直接部署到任何静态服务器 |

## CodeMirror 6 包依赖

```
@codemirror/state        - 编辑器状态管理
@codemirror/view         - 编辑器视图
@codemirror/lang-json    - JSON 语言支持（语法高亮、自动补全）
@codemirror/lint         - JSON 语法校验
@codemirror/commands     - 基础快捷键
```

## 布局结构

```
+--------------------------------------------------------------+
|  Toolbar:  [格式化]  [压缩]  [复制]       搜索框: [________]   |
+----------------------------+---------------------------------+
|        CodeMirror 编辑器    |         树形视图                 |
|   (JSON 输入/编辑区)        |   (结构化浏览/交互)              |
|                            |                                 |
|  • 语法高亮                 |  ┌─ root (object) [3 keys]      |
|  • 行号                    |  ├─ name: "JsonSight"           |
|  • 错误波浪线               |  ├─ version: "1.0.0"            |
|  • 括号匹配                 |  └─ features: [...] [3 items]   |
|                            |     ├─ [0]: "format"            |
|                            |     ├─ [1]: "tree"              |
|                            |     └─ [2]: "search"            |
+----------------------------+---------------------------------+
```

**布局说明**：
- 顶部工具栏：格式化按钮（核心）、压缩/复制按钮、全局搜索框
- 下方左右分栏（固定 50/50）：左侧 CodeMirror 编辑器，右侧树形视图
- v1 不做可拖拽分隔线、深色模式切换、状态栏

## 组件树

```
App
├── Toolbar
│   ├── FormatButton       — 一键格式化（美化缩进）
│   ├── CompressButton     — 压缩/转义
│   ├── CopyButton         — 复制到剪贴板
│   └── SearchInput        — 全局搜索框
├── SplitPane (固定 50/50 分栏)
│   ├── EditorPanel
│   │   └── CodeMirrorInstance (封装组件)
│   └── TreePanel
│       └── JsonTree (递归组件)
│           ├── ToggleIcon  — 折叠/展开箭头
│           ├── NodeKey     — 键名
│           ├── NodeValue   — 值（字符串/数字/布尔/null）
│           ├── Children    — 子节点列表（递归 JsonTree）
│           └── LoadMore    — 大数组分批加载按钮（>50 项时显示）
```

## 数据流

```
用户输入 JSON 文本
       │
       ▼
  CodeMirror UpdateListener 回调
       │
       ▼
  智能防抖 (基于文件大小)
  ├── <10KB: 即刻解析
  ├── 10-100KB: 200ms 防抖
  └── >100KB: 500ms 防抖
       │
       ▼
  JSON.parse 尝试解析
       │
  ┌────┴────────────┐
  ▼                 ▼
成功              失败
  │                 │
  ▼                 ▼
parsedJson 更新    计算行列号
  │                 │  优先用 position 手动计算
  ▼                 │  回退正则解析错误消息
树重渲染            │
(保留旧内容         ▼
 直到解析成功)    编辑器标注波浪线
  │               parseError 更新
  ▼               (保留旧树不变)
flattenJson 缓存
  │
  ▼
搜索结果匹配 + 高亮
```

### 状态同步机制

事件驱动 + 手动更新。CodeMirror 通过 `EditorView.updateListener` 回调触发解析流程。解析结果存入模块级闭包变量，手动调用树组件的 `render()` 方法更新 DOM。零依赖，显式调用链路好调试。

### 核心状态

```typescript
interface AppState {
  rawText: string;               // CodeMirror 中的原始文本
  parsedJson: unknown | null;    // 解析后的 JSON（null = 初次 / 解析失败）
  parseError: ParseError | null; // 当前解析错误
  expandedPaths: Set<string>;    // 树中展开的节点路径
  searchQuery: string;
  searchResults: string[];       // 匹配的 JSON 路径列表
  lastValidJson: unknown | null; // 上一次成功解析的结果（失败时保留显示）
}
```

### ParseError 与位置计算

```typescript
interface ParseError {
  message: string;
  line: number;
  column: number;
  position: number;
}

function calcLineCol(text: string, position: number): { line: number; column: number } {
  const before = text.slice(0, position);
  const line = (before.match(/\n/g) || []).length + 1;
  const lastNewline = before.lastIndexOf('\n');
  const column = lastNewline === -1 ? position + 1 : position - lastNewline;
  return { line, column };
}
```

**兼容策略**：优先使用 `position` 属性手动计算行列号（跨浏览器通用）。如果浏览器未提供 position（罕见），回退正则解析错误消息字符串。

## 搜索策略

**单一搜索系统**——去掉 CodeMirror 内置搜索，使用统一的 JSON 路径搜索。

1. 解析成功后自动将 JSON 平铺为 `路径 → 值` 的映射表（作为缓存）
2. 用户在顶部搜索框输入关键词，同时在**键名**和**值的字符串形式**中匹配
3. 匹配结果返回 JSON 路径列表，在树形视图中高亮对应节点
4. 点击搜索结果：自动展开到对应层级 + 滚动到视口内 + 在编辑器中跳转到对应行

```typescript
function flattenJson(
  obj: unknown,
  prefix = '$'
): Array<{ path: string; key: string; value: string }> {
  // 递归平铺，返回路径 + 键名 + 值的字符串形式
  // 数组索引用 [0], [1] 表示
}

function searchInJson(flat: FlatEntry[], query: string): string[] {
  const lower = query.toLowerCase();
  return flat
    .filter(e => e.key.toLowerCase().includes(lower) || e.value.toLowerCase().includes(lower))
    .map(e => e.path);
}
```

**匹配高亮**：搜索匹配的节点在树中添加高亮 CSS class（Tailwind `bg-yellow-100`），在编辑器中通过 `@codemirror/lint` 不适用——改用搜索词在编辑器中做文本高亮标记。

## 文件拖入

监听 `drop` 事件，读取 `.json` 文件内容填入编辑器。同时也保留粘贴入口。

```typescript
// 在编辑器区域或整个页面监听
document.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files[0];
  if (file?.name.endsWith('.json')) {
    const reader = new FileReader();
    reader.onload = () => setRawText(reader.result as string);
    reader.readAsText(file);
  }
});
```

## 性能处理

- **大 JSON（>100KB）**：树形视图默认只展开前 2 层，避免一次性渲染海量 DOM 节点
- **大数组（>50 项）**：数组节点默认只展示前 50 项，底部显示 Load More 按钮，每次加载 50 项
- **解析防抖**：基于文件大小智能分配——<10KB 即刻解析、10-100KB 200ms 防抖、>100KB 500ms 防抖
- **搜索**：平铺后的路径表缓存，仅在解析成功后重建；搜索时只遍历键名字符串
- **编辑器**：CodeMirror 6 内置增量解析和视口虚拟化，天然支持大文件
- **解析**：`JSON.parse` 是同步操作，对 10MB 以内的 JSON 文件足够快

## TypeScript 类型生成（远期功能）

解析 JSON 后，根据结构生成 TypeScript 类型：

```typescript
// 输入: { "name": "JsonSight", "version": "1.0.0", "tags": ["json", "tool"] }
// 输出:
interface Root {
  name: string;
  version: string;
  tags: string[];
}
```

核心逻辑：遍历 JSON 对象 → 推断字段类型 → 处理可选字段 → 生成格式化代码。

## 项目结构

```
JsonSight/
├── docs/
│   └── design.md          # 本文件
├── src/
│   ├── main.ts            # 入口：挂载 App
│   ├── App.ts             # 根组件：组装 Toolbar + SplitPane
│   ├── state.ts           # 全局状态 + 更新函数
│   ├── components/
│   │   ├── Toolbar.ts     # 顶部工具栏（格式化/压缩/复制按钮 + 搜索框）
│   │   ├── EditorPanel.ts # 左侧 CodeMirror 编辑器封装
│   │   ├── TreePanel.ts   # 右侧树形视图容器
│   │   └── JsonTree.ts    # 递归树节点组件（折叠/展开/分批渲染）
│   ├── utils/
│   │   ├── json.ts        # JSON 解析、格式化、压缩
│   │   └── flatten.ts     # JSON 平铺 + 搜索匹配
│   └── styles/
│       └── main.css       # Tailwind 入口
├── tests/
│   ├── json.test.ts       # 解析、格式化、压缩、错误位置计算
│   ├── flatten.test.ts    # 平铺、搜索匹配、边界情况
│   └── state.test.ts      # 状态更新逻辑
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
└── README.md
```

## 测试策略

- **框架**：Vitest（Vite 生态原生，零配置）
- **覆盖率目标**：80%（语句/分支/函数）
- **测试范围**：
  - `json.test.ts`：正常 JSON 解析、畸形 JSON、空输入、格式化输出、压缩输出、position → 行列转换
  - `flatten.test.ts`：嵌套对象平铺、数组平铺、空对象/空数组、搜索匹配/无匹配、中文键名、特殊字符
  - `state.test.ts`：防抖逻辑、解析失败保留旧状态、搜索状态更新
- **运行**：`npm run test`（vitest run）、`npm run test:watch`（开发模式）

## 构建与部署

```bash
npm install
npm run dev      # 开发模式，Vite HMR
npm run build    # 产出 dist/ 目录
npm run preview  # 预览构建产物
```

`dist/` 目录内容可直接部署到 GitHub Pages、Vercel、Netlify 或任何静态文件服务器。

## NOT IN SCOPE (v1 不包含)

以下功能在 Office Hours 阶段讨论过，但在工程审查中明确推迟到后续版本：

| 功能 | 推迟原因 |
|------|----------|
| 可拖拽分隔线 | 固定 50/50 分栏足够用，减少 SplitPane 组件复杂度 |
| 深色模式切换 | 统一使用浅色主题，减少 ThemeToggle + 暗色 CSS 变量 |
| 状态栏（行列/节点数/大小） | 信息展示非核心交互，v2 再加 |
| 文件导出按钮 | 用户可直接从编辑器复制，浏览器下载可用右键 |
| 清空按钮 | 编辑器自带全选删除，不是必须的独立按钮 |
| TypeScript 类型生成 | P1 功能，待核心三功能稳定后再加 |

## 工程审查摘要

| # | 决定 | 影响 |
|----|------|------|
| D1 | 状态同步：事件驱动 + 手动更新 | CodeMirror UpdateListener → 解析 → 手动 render() |
| D2 | 解析防抖：按文件大小智能分配 | <10KB 即刻 / 10-100KB 200ms / >100KB 500ms |
| D3 | 搜索合并：单一 JSON 路径搜索 | 去掉 @codemirror/search，自研统一搜索 |
| D4 | 错误定位：position 计算 + 正则回退 | 跨浏览器兼容 |
| D5 | 解析失败 UI：保留上次成功结果 | 编辑过程不闪烁 |
| D6 | 移除 typescript.ts（远期模块） | v1 文件树清理 |
| D7 | JsonTree + JsonNode 合并 | 一个递归组件 |
| D8 | 移除 Fuse.js 依赖 | 零外部搜索依赖 |
| D9 | 测试：Vitest + 80% 覆盖率 | 3 个测试文件 |
| D10 | 大数组：分批渲染 50 项/次 | DOM 节点数可控 |
