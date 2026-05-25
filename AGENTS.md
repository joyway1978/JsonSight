# PROJECT KNOWLEDGE BASE

**Generated:** 2026-05-25
**Commit:** 8484f76 — feat: JsonSight v0.1
**Branch:** main

## OVERVIEW

纯前端 JSON 查看/编辑工具。无框架原生 DOM + TypeScript strict + Tailwind CSS v4 (Vite 插件) + CodeMirror 6。事件驱动 + 不可变状态更新。零后端依赖，部署为纯静态文件。

## STRUCTURE

```
./
├── index.html           # Vite SPA 入口
├── src/
│   ├── main.ts          # 应用挂载
│   ├── App.ts           # 根组件（布局 + 事件接线）
│   ├── state.ts         # 状态管理 + 自适应防抖
│   ├── components/
│   │   ├── Toolbar.ts       # Format / Compress / Copy / Search 工具栏
│   │   ├── EditorPanel.ts   # CodeMirror 6 编辑器封装
│   │   ├── TreePanel.ts     # 树形视图容器
│   │   └── JsonTree.ts      # 递归树节点渲染（含分页加载）
│   ├── utils/
│   │   ├── json.ts          # parseJson / formatJson / compressJson / calcLineCol
│   │   └── flatten.ts       # flattenJson / searchInJson
│   └── styles/
│       └── main.css         # Tailwind v4 导入
├── tests/               # Vitest 单元测试（仅 utils + state 层）
├── dist/                # Vite 构建输出
└── docs/
    └── design.md        # 设计文档（架构决策 D1-D10）
```

## WHERE TO LOOK

| 想做的事 | 位置 | 说明 |
|---------|------|------|
| 修改解析逻辑 | `src/utils/json.ts:16-47` | `parseJson()` — 返回 `ParseResult` 判别联合类型 |
| 添加工具栏按钮 | `src/components/Toolbar.ts:8-47` | 扩展 `ToolbarCallbacks`，在 `App.ts` 中处理回调 |
| 修改树形渲染 | `src/components/JsonTree.ts:10-174` | 递归 DOM 生成，数组分页 50 条/次 |
| 修改编辑器行为 | `src/components/EditorPanel.ts:7-49` | CodeMirror 6 扩展链 |
| 修改状态逻辑 | `src/state.ts:30-135` | 不可变更新：`{ ...state, field: newValue }` |
| 修改搜索逻辑 | `src/utils/flatten.ts:96-111` | 大小写不敏感匹配键名和值 |
| 查看架构决策 | `docs/design.md` | D1-D10 工程师决策记录 |

## CONVENTIONS

### TypeScript
- **引号**: 双引号，import 路径和字符串统一 `"./utils/json"` `"strict"`
- **分号**: 所有语句末尾必加
- **尾逗号**: 不加。对象和参数列表最后一项无尾逗号
- **函数声明**: 顶层/导出函数用 `function` 关键字；回调/闭包用箭头函数
- **类型注解**: 函数必须声明返回类型 `export function parseJson(text: string): ParseResult`
- **const > let**: 优先 `const`，仅需重赋值时用 `let`
- **unknown > any**: 不出现 `any`。JSON 数据统一 `unknown`

### 命名
- **文件**: 组件 PascalCase（`Toolbar.ts`），工具/状态 camelCase（`json.ts` `state.ts`），样式 kebab-case（`main.css`）
- **接口/类型**: PascalCase（`AppState` `ParseResult` `ToolbarCallbacks`）
- **函数**: camelCase 动词开头（`createAppState` `parseJson` `flattenJson`）
- **常量**: 模块级 `UPPER_SNAKE_CASE`（`MAX_DEPTH = 100` `VALUE_CLASS`）

### 状态管理
- **不可变更新**: 始终返回新对象 `return { ...state, rawText: text }`
- **不可变 Set**: 展开创建 `const next = new Set(state.expandedPaths); next.add(path)`
- **判别联合类型**: 通过 `result.success` 真假窄化分支

### 测试 (Vitest)
- 文件: `tests/*.test.ts`，与源文件 1:1 对应
- 导入: `import { describe, it, expect } from "vitest"`
- 纯函数测试: 零 mock（仅 `vi.useFakeTimers()` 用于防抖测试）
- 边界: 必须覆盖中文键名/值、空输入、特殊字符

### CSS
- Tailwind v4 通过 `@tailwindcss/vite` 插件集成
- 入口: `src/styles/main.css` → `@import "tailwindcss"`

## ANTI-PATTERNS (THIS PROJECT)

**绝对禁止：**

| # | 反模式 | 说明 |
|---|--------|------|
| 1 | `document.execCommand()` | 已废弃。只用 `navigator.clipboard.writeText()` |
| 2 | 空 catch 块 | 至少 `console.warn()`。禁止 `catch (_) { /* nothing */ }` |
| 3 | `as` 类型断言绕过 | 对 `unknown` JSON 数据用类型守卫替代 `value as SomeType` |
| 4 | `any` 类型 | 项目中不出现。用 `unknown` + 窄化 |
| 5 | `innerHTML` 赋值 | 用 `replaceChildren()` 或 `textContent` 替代 |
| 6 | `new Blob([text]).size` | 用 `new TextEncoder().encode(text).length` 获取字节数 |
| 7 | 模块级可变状态 | 避免 `let` 在模块顶层声明（App.ts 现状需重构） |
| 8 | `@ts-ignore` / `@ts-expect-error` | 从未使用，禁止引入 |

**v1 不要实现（来自 design.md）：**
- 可拖拽分隔线、深色模式切换、状态栏、文件导出按钮、清空按钮、TypeScript 类型生成

## COMMANDS

```bash
npm run dev         # Vite HMR 开发 → http://localhost:5173
npm run build       # 生产构建 → dist/
npm run preview     # 预览构建产物
npm run test        # Vitest 单次运行
npm run test:watch  # Vitest 监听模式
npm run typecheck   # tsc --noEmit 类型检查
```

**CI 建议流程**（当前无 CI 配置）：
```bash
npm ci && npm run typecheck && npm run test && npm run build
```

## NOTES

- **JSON 路径格式**: 根 `$`，对象属性 `.key`，数组索引 `[n]`
- **防抖策略**: 按 Blob size 自适应 — <10KB 即刻，10-100KB 200ms，>100KB 500ms（见 `state.ts:84-136`）
- **大数组分页**: 树形视图每次渲染 50 项，点击 "Load more" 加载下一批（见 `JsonTree.ts:122-174`）
- **CodeMirror 继承**: 编辑器用 CM6 原生 API，未封装成 Web Component。`EditorPanel.ts` 是薄封装层
- **无 LSP 配置**: 本项目无 ESLint/Prettier。风格规则见上方 CONVENTIONS，仅 `npm run typecheck` 做类型检查
