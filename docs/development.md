# 开发流程

本文档记录 Python Learning Studio 第一阶段开发方式。

## 环境要求

- Windows
- Node.js 20.19+ 或 22.12+
- Python 3.11+
- Rust toolchain
- Tauri Windows prerequisites：Microsoft C++ Build Tools 与 Microsoft Edge WebView2

## 安装依赖

```powershell
npm install
cd backend
python -m pip install -e ".[dev]"
```

## 启动开发版桌面应用

```powershell
npm run dev
```

`npm run dev` 会调用 Tauri。Tauri 的 `beforeDevCommand` 会运行 `npm run dev:services`，同时启动：

- Vite frontend：`http://127.0.0.1:5173`
- Python backend：`http://127.0.0.1:8765`

## 分开启动服务

调试某一侧时可以分开启动，便于确认问题来自 frontend、backend 还是 Tauri shell。

```powershell
npm run dev:web
```

`npm run dev:web` 只启动 Vite frontend。

```powershell
npm run dev:backend
```

`npm run dev:backend` 会进入 `backend` 并启动 FastAPI development server。

```powershell
npm run dev:services
```

`npm run dev:services` 同时启动 frontend 与 backend，但不启动 Tauri 桌面窗口。

## 验证命令

```powershell
npm run typecheck
npm run test:frontend -- --run
npm run build:web
cd backend
python -m pytest -v
```

## 桌面端构建

```powershell
npm run tauri -- build
```

这条命令会走 Tauri production build。当前 milestone 尚未把 Python backend 打包为 sidecar，因此它主要用于验证桌面壳、frontend build 与 Tauri 配置链路。

## 协作边界

Codex desktop 负责项目骨架、backend、数据模型、API contract、测试与文档。涉及文件包括 `backend/`、`docs/contracts/`、`content/`、`src/shared/api/` 以及与运行链路相关的配置。

Open Design CLI 负责 frontend 体验设计与细化实现。它可以修改 `src/features/`、`src/styles/` 与页面组件，但需要遵守 `docs/project-context.md` 中的产品方向、视觉风格和 API contract。

两边协作时，以 `docs/contracts/api.md` 作为 frontend/backend 的边界文档，以 `docs/project-context.md` 作为产品和风格的公共上下文。新增核心设想或暂缓功能时，记录到 `docs/backlog/` 或 `docs/superpowers/specs/`，避免只留在某一个对话窗口里。

## 打包说明

当前 milestone 优先建立开发态一体化。Production packaging 中的 Python backend sidecar 需要单独 spec，因为它涉及 PyInstaller、Tauri externalBin、Windows 路径和发布体积。
