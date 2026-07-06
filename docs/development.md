# Development Workflow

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

## 验证命令

```powershell
npm run typecheck
npm run test:frontend -- --run
npm run build:web
cd backend
python -m pytest -v
```

## Packaging 说明

当前 milestone 优先建立开发态一体化。Production packaging 中的 Python backend sidecar 需要单独 spec，因为它涉及 PyInstaller、Tauri externalBin、Windows 路径和发布体积。
