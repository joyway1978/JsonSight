# JsonSight

纯前端 JSON 查看与编辑工具，TypeScript + Tailwind CSS v4 + CodeMirror 6 构建，零后端依赖。

## 功能

- **JSON 编辑** — CodeMirror 6 驱动的编辑器，语法高亮、自动补全、错误波浪线提示
- **树形视图** — 递归渲染 JSON 结构，折叠/展开节点，大数组分页加载
- **全文搜索** — 同时搜索键名和值，匹配节点高亮，200ms 防抖
- **一键格式化** — 美化缩进输出
- **一键压缩** — 去空格/转义输出
- **一键复制** — 复制到剪贴板（含 `execCommand` 回退）
- **智能解析** — 根据文件大小自适应防抖（<10KB 即刻、10–100KB 200ms、>100KB 500ms）

## 快速开始

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:5173`。

## 命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 开发模式（Vite HMR） |
| `npm run build` | 生产构建 → `dist/` |
| `npm run preview` | 预览构建产物 |
| `npm run test` | 运行测试（Vitest） |
| `npm run typecheck` | TypeScript 类型检查 |

## 技术栈

| 层 | 选择 |
|----|------|
| 打包 | Vite |
| 语言 | TypeScript (strict) |
| 样式 | Tailwind CSS v4 |
| 编辑器 | CodeMirror 6 |
| 测试 | Vitest (80% 覆盖率) |
| 状态 | 事件驱动 + 不可变更新 |
| 部署 | 纯静态 (`dist/`) |

## 项目结构

```
src/
├── main.ts              # 入口
├── App.ts               # 根组件（布局 + 事件接线）
├── state.ts             # 状态管理 + 防抖
├── components/
│   ├── Toolbar.ts       # 工具栏（Format/Compress/Copy/Search）
│   ├── EditorPanel.ts   # CodeMirror 编辑器封装
│   ├── TreePanel.ts     # 树形视图容器
│   └── JsonTree.ts      # 递归树节点渲染
└── utils/
    ├── json.ts          # JSON 解析/格式化/压缩
    └── flatten.ts       # JSON 平铺 + 搜索
```

## 部署

`dist/` 目录可直接部署到 GitHub Pages、Vercel、Netlify 等任意静态服务器。
