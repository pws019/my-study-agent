# my-study-agent

This project was created with [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack), a modern TypeScript stack that combines React, React Router, Hono, TRPC, and more.

## Features

- **TypeScript** - For type safety and improved developer experience
- **React Router** - Declarative routing for React
- **TailwindCSS** - Utility-first CSS for rapid UI development
- **Shared UI package** - shadcn/ui primitives live in `packages/ui`
- **Hono** - Lightweight, performant server framework
- **tRPC** - End-to-end type-safe APIs
- **workers** - Runtime environment
- **Turborepo** - Optimized monorepo build system

## Getting Started

First, install the dependencies:

```bash
pnpm install
```

Then, run the development server:

```bash
pnpm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser to see the web application.
The API is running at [http://localhost:3000](http://localhost:3000).

## UI Customization

React web apps in this stack share shadcn/ui primitives through `packages/ui`.

- Change design tokens and global styles in `packages/ui/src/styles/globals.css`
- Update shared primitives in `packages/ui/src/components/*`
- Adjust shadcn aliases or style config in `packages/ui/components.json` and `apps/web/components.json`

### Add more shared components

Run this from the project root to add more primitives to the shared UI package:

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import shared components like this:

```tsx
import { Button } from "@my-study-agent/ui/components/button";
```

### Add app-specific blocks

If you want to add app-specific blocks instead of shared primitives, run the shadcn CLI from `apps/web`.

## Deployment & Cloudflare Resources (Cloudflare 资源配置说明)

This project is deployed to **Cloudflare Workers** as a **Single-Worker Monolith** managed by **Alchemy** (IaC).

### 🏗️ 架构设计 (Architecture)
*   **单 Worker 混合部署**：前端 React Router 静态打包文件与 Hono API 服务打包在同一个名为 `server` 的 Worker 中运行。
*   **边缘静态拦截 (Static Assets)**：前端静态资源由 Cloudflare Edge Native CDN 直接进行极速分发，不消耗 Worker 运行时算力。
*   **SPA 客户端路由回退**：开启了 `single-page-application` 404 回退，保证前端前端客户端路由正常。
*   **反向代理 (Local Reverse Proxy)**：在本地开发模式下，Hono 会自动将静态请求代理到内存中的 Vite 服务（`http://localhost:5173`），实现即时热重载（HMR），无需频繁编译。

### 📦 绑定的 Cloudflare 资源 (Resources & Bindings)
当运行 `pnpm run deploy` 时，Alchemy 会在您的 Cloudflare 账户中自动创建并绑定以下资源：

1.  **KV 命名空间 (`agent-memory-kv`)**：
    *   **本地绑定名**：`c.env.KV`
    *   **用途**：用于持久化存储 Agent 的聊天上下文（Memory），支持 24 小时自动过期（TTL）。
    *   **防撞机制**：系统读取客户端 `CF-Connecting-IP` 并在 KV 键名中拼入 `thread:${ip}:${threadId}`，确保不同用户的会话数据完全安全隔离。
2.  **加密密钥 (Cloudflare Secrets)**：
    *   **绑定名**：`c.env.GEMINI_API_KEY`
    *   **安全性**：使用 `alchemy.secret` 方式进行上传。明文密钥保存在本地 gitignored 的 `.env` 中，部署时由 IaC 自动加密上传。在线上控制台呈现为掩码掩盖（`••••••••`），绝不泄漏至代码库。
3.  **自定义域名 (Custom Domains)**：
    *   **绑定域名**：`agent.doyouadoreme.online`（仅在 `production` 阶段生效）。
    *   **自动 DNS & SSL**：部署时由 Alchemy 自动在您的 Cloudflare 账户中添加对应的 DNS `agent` 子域名解析记录，并由 Cloudflare 自动签发和维护 SSL/TLS 证书。

### 🚀 部署指令 (Deployment Commands)

*   **本地开发**：`pnpm run dev`
*   **云端部署**：`pnpm run deploy` (自动执行前端 build 并部署到 Cloudflare)
*   **云端销毁**：`pnpm run destroy` (销毁 Cloudflare 上的 Worker 及其绑定资源)

## Project Structure

```
my-study-agent/
├── apps/
│   ├── web/         # Frontend application (React + React Router)
│   └── server/      # Backend API (Hono, TRPC)
├── packages/
│   ├── ui/          # Shared shadcn/ui components and styles
│   ├── api/         # API layer / business logic
```

## Available Scripts

- `pnpm run dev`: Start all applications in development mode
- `pnpm run build`: Build all applications
- `pnpm run dev:web`: Start only the web application
- `pnpm run dev:server`: Start only the server
- `pnpm run check-types`: Check TypeScript types across all apps
