# Claude Code WebUI

Web UI for Claude Code with ACP (Agent Client Protocol) integration.

## 🎯 项目简介

这是一个为 Claude Code 打造的现代化 Web 界面，提供：
- 🎨 精美的 Material Design UI（浅色/深色主题）
- 💬 完整的会话管理和历史记录
- 🔌 基于 WebSocket 的实时通信
- 📁 无限滚动会话列表（瀑布流加载）
- ⚡ 高性能（Fastify + React + Vite）

## 🏗️ 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│          浏览器 (Chrome/Edge)                                │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ 对话列表面板 │  │  对话内容    │  │ 输入面板     │       │
│  │ (Sidebar)    │  │  (Messages)  │  │ (@mention/   │       │
│  │              │  │              │  │  paste image)│       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│                          │                                    │
│                          ▼                                    │
│              ACP WebSocket Client                            │
│         (JSON-RPC over WebSocket)                            │
└─────────────────────────┬───────────────────────────────────┘
                          │ ws://localhost:3737/ws
                          │
┌─────────────────────────▼───────────────────────────────────┐
│              Node.js WebSocket Server                        │
│                                                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │         ACP WebSocket Bridge                         │    │
│  │  - 将 WebSocket 消息转换为 ACP 调用                 │    │
│  │  - 流式响应转发                                      │    │
│  │  - 会话状态同步                                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                          │                                    │
│                          ▼                                    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │   @zed-industries/claude-code-acp                    │    │
│  │   (ClaudeAcpAgent - 已安装的 ACP 实现)              │    │
│  └─────────────────────────────────────────────────────┘    │
└───────────────────────────────────────────────────────────────┘
```

**核心理念**：通过 ACP 协议复用 Claude Code 的所有业务逻辑，无需重复实现。

## ✅ 已实现功能

### 后端（Fastify 服务器）

- ✅ **Fastify 服务器**
  - 端口：3737（默认）
  - WebSocket 端点：`ws://localhost:3737/ws`
  - REST API 端点：`http://localhost:3737/api`

- ✅ **REST API**
  - `GET /api/sessions` - 会话列表（支持分页：offset/limit）
    - 返回格式：`{ sessions, total, offset, limit, hasMore }`
  - `GET /api/sessions/:id` - 单个会话详情
  - `GET /api/health` - 健康检查

- ✅ **SessionManager**
  - 从 `~/.claude/projects/` 读取 JSONL 文件
  - 解析会话元数据（slug、cwd、timestamp、messageCount）
  - 自动过滤空会话文件
  - 支持分页加载

- ✅ **ACP WebSocket 桥接**
  - JSON-RPC over WebSocket 实现
  - 为后续对话功能准备好的 ACP 集成层

### 前端（React + Material-UI）

- ✅ **完整的 Material Design 布局**
  - 顶部 AppBar（标题 + 主题切换按钮）
  - 左侧持久化 Drawer（可展开/收起）
  - 右侧主内容区域

- ✅ **会话列表组件**
  - 🆕 "New Conversation" 按钮（左上角）
  - 🔍 实时搜索框（可搜索 slug 和工作目录）
  - 📜 **无限滚动/瀑布流**
    - Intersection Observer API 实现
    - 每次加载 20 个会话
    - 滚动到底部自动加载更多
    - 搜索时禁用自动加载
  - ⏰ 智能时间显示（Just now, 5m ago, 2h ago, 3d ago 等）
  - 📊 底部统计（显示当前筛选数 / 总数）
  - ✨ 会话选中高亮

- ✅ **对话内容区域**（占位组件，待实现）
  - 欢迎界面
  - 消息显示区域框架

- ✅ **主题系统**
  - 浅色主题（Material Design Light）
  - 深色主题（Material Design Dark）
  - 右上角一键切换
  - 主题偏好持久化（localStorage）

- ✅ **状态管理**
  - Zustand 状态管理
  - WebSocket 连接状态
  - 当前会话 ID

## 🚧 待实现功能

### 阶段 2：核心对话功能（下一步）
- [ ] 加载并显示会话消息历史
- [ ] 消息气泡组件（用户/助手消息）
- [ ] Markdown 渲染 + 代码高亮
- [ ] Thinking 块显示（可折叠）
- [ ] 工具调用显示
- [ ] 流式响应实时追加

### 阶段 3：消息输入
- [ ] 多行文本输入框
- [ ] 发送消息功能（调用 ACP prompt）
- [ ] @ 文件引用（自动补全）
- [ ] Ctrl+V 图片粘贴
- [ ] 文件选择器（多选）
- [ ] 命令支持（/commit, /plan 等）

### 阶段 4：新建对话
- [ ] 新建对话对话框
- [ ] 工作目录选择（File System Access API）
- [ ] 调用 ACP newSession

### 阶段 5：工具调用支持
- [ ] 权限请求对话框（ACP requestPermission）
- [ ] 工具执行结果显示
- [ ] 权限缓存管理
- [ ] Plan 模式（TODO 列表显示）

### 阶段 6：CLI 集成
- [ ] `claude --webui` 命令
- [ ] 会话传递机制（ACP resumeSession）
- [ ] 自动打开浏览器
- [ ] 优雅退出 CLI

### 未来优化
- [ ] 子代理会话显示（subagents 目录）
- [ ] 虚拟滚动优化（超大会话列表）
- [ ] 会话导出/导入
- [ ] 设置面板（API key、模型选择等）

## 🛠️ 技术栈

### 后端
- **运行时**：Node.js 18+
- **框架**：Fastify 4.26（比 Express 快 2-3 倍）
- **WebSocket**：@fastify/websocket
- **语言**：TypeScript（严格模式）
- **ACP 集成**：@zed-industries/claude-code-acp

### 前端
- **框架**：React 18
- **构建工具**：Vite 5（快速 HMR）
- **UI 库**：Material-UI v5（Google Material Design）
- **状态管理**：Zustand
- **样式**：Emotion（MUI 内置）
- **语言**：TypeScript

## 📂 项目结构

```
claude-code-webui/
├── package.json
├── tsconfig.json              # 前端 TS 配置
├── tsconfig.server.json       # 后端 TS 配置
├── vite.config.ts             # Vite 配置
├── README.md                  # 本文件
│
├── server/                    # Node.js 后端
│   ├── index.ts               # 服务器入口
│   ├── config.ts              # 配置（端口、路径等）
│   ├── websocket-bridge.ts    # WebSocket ↔ ACP 桥接
│   └── session-manager.ts     # JSONL 会话管理
│
├── src/                       # React 前端
│   ├── main.tsx               # React 入口
│   ├── App.tsx                # 根组件
│   ├── index.css              # 全局样式
│   │
│   ├── components/
│   │   ├── Layout/
│   │   │   └── AppLayout.tsx           # 主布局（AppBar + Drawer）
│   │   └── Conversation/
│   │       ├── ConversationList.tsx    # 会话列表（左侧）
│   │       └── ConversationView.tsx    # 对话内容（右侧）
│   │
│   ├── hooks/
│   │   ├── useWebSocket.ts    # WebSocket 连接管理
│   │   └── useACPClient.ts    # ACP JSON-RPC 客户端
│   │
│   ├── store/
│   │   └── uiStore.ts         # UI 状态（主题、侧边栏、当前会话）
│   │
│   └── theme/
│       └── index.ts           # MUI 主题配置（浅色/深色）
│
├── public/                    # 静态资源
│   └── index.html
│
└── dist/                      # 构建输出
    ├── client/                # 前端构建
    └── server/                # 后端构建
```

## 🚀 开发指南

### 环境要求

- Node.js 18+
- Claude Code 已安装（`npm install -g @anthropic-ai/claude-code`）
- Chrome 或 Edge 浏览器（需要 File System Access API 支持）

### 安装依赖

```bash
cd claude-code-webui
npm install
```

### 启动开发服务器

**方式一：并行启动（推荐）**
```bash
npm run dev
```

**方式二：分别启动**
```bash
# 终端 1：后端
npm run dev:server

# 终端 2：前端
npm run dev:client
```

服务器启动后：
- 后端：http://localhost:3737
- 前端：http://localhost:5173（会自动打开浏览器）
- WebSocket：ws://localhost:3737/ws

### 构建生产版本

```bash
npm run build
npm start
```

生产模式下，后端同时提供静态文件服务和 API。

### 类型检查

```bash
npm run typecheck
```

## 📊 当前状态

### 运行效果

访问 http://localhost:5173 可以看到：

1. **左侧侧边栏**
   - "New Conversation" 按钮
   - 搜索框
   - 10 个有效会话列表
   - 底部显示 "10 conversations"

2. **顶部栏**
   - 汉堡菜单（切换侧边栏）
   - "Claude Code WebUI" 标题
   - 主题切换按钮（☀️/🌙）

3. **右侧主区域**
   - 欢迎界面（选择会话后显示对话内容）

### 开发进度

**阶段 1: 基础架构** - ✅ 已完成（2026-03-02）

- [x] 项目结构搭建
- [x] Fastify 服务器 + WebSocket
- [x] ACP 协议集成准备
- [x] 会话列表 API + 分页
- [x] React 应用 + Material-UI
- [x] 完整的布局组件
- [x] 会话列表组件（支持无限滚动）
- [x] 主题系统
- [x] WebSocket 客户端基础

**下一步**：实现阶段 2 - 核心对话功能

## 🔧 CLI 集成（计划中）

### 从 CLI 启动 WebUI

```bash
claude --webui
```

### 会话中切换到 WebUI

在活跃的 Claude Code 会话中：

```bash
/webui
```

这将：
1. 保存当前会话状态
2. 启动 WebUI 服务器
3. 在浏览器中打开当前会话
4. CLI 优雅退出

## 🎨 UI 设计理念

- **Material Design 3.0** - 遵循 Google 设计规范
- **响应式** - 适配不同屏幕尺寸
- **无障碍** - 支持键盘导航和屏幕阅读器
- **性能优先** - 虚拟滚动、懒加载、代码分割
- **用户体验** - 平滑动画、即时反馈、错误处理

## 📝 开发日志

### 2026-03-02
- ✅ 初始化项目结构
- ✅ 搭建 Fastify 后端服务器
- ✅ 实现 SessionManager（JSONL 解析）
- ✅ 创建 REST API（分页支持）
- ✅ 搭建 React 前端（Vite + MUI）
- ✅ 实现完整的 Material Design 布局
- ✅ 实现会话列表组件（无限滚动）
- ✅ 实现主题切换功能
- ✅ 解决会话文件解析问题（slug 提取）

## 📄 许可证

MIT

---

**项目位置**：`D:/workspace/workspace/claude_code/claude-code-webui/`

**最后更新**：2026-03-02
