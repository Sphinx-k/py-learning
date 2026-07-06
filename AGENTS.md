# AGENTS

## 项目定位

Python Learning Studio 是一个个人 Windows 桌面学习软件。目标用户就是项目所有者本人，用来长期学习 Python，并逐步进入高级 Python 与 bioinformatics 方向。

这个项目优先追求长期可用、专业清爽、温暖克制和可持续迭代。不要把它做成通用 SaaS、营销页、玩具化教程或冷感 developer tool。

## 语言与文件规范

- Markdown 正文默认使用中文。
- 专业名词、技术栈名称、API 名称、命令、文件路径、schema 字段名和代码标识符可以保留英文。
- 文件名和目录名使用英文。
- 新增文档应放在 `docs/` 下，除非是根目录协作文件。

## 协作边界

Codex desktop 主要负责：

- `backend/`
- `docs/contracts/`
- `content/`
- `src/shared/api/`
- Tauri/backend/frontend 集成链路
- 数据模型、API contract、测试和项目文档

Open Design / Codex CLI 主要负责：

- `src/features/workbench/`
- `src/features/visualization/`
- `src/styles/`
- `src/app/`
- frontend 交互、布局、视觉层级和状态设计

Open Design / Codex CLI 不应随意修改：

- `backend/`
- `docs/contracts/api.md` 的接口语义
- `src-tauri/`
- `package.json` dependency
- `content/` schema

如果确实需要越过边界，先在最终说明里明确原因、影响范围和需要 Codex desktop 后续确认的点。

## 产品结构

保留三栏 workbench：

- 左栏：课程路径、章节、练习和学习导航
- 中栏：学习内容、代码输入、运行或分析控制、输出区域
- 右栏：可切换 visualization lens 面板

不要把第一屏改成 landing page。第一屏应该就是可工作的学习工作台。

当前 MVP lens 是 `syntax-structure`。它来自：

- frontend：`src/features/visualization/SyntaxStructurePanel.tsx`
- API client：`src/shared/api/client.ts`
- backend contract：`docs/contracts/api.md`

## 视觉约束

整体风格是温暖、克制、editorial 的 personal studio。

必须遵守：

- 浅色底：cream paper `#F5F4EE`
- 深色文字：warm charcoal `#1F1E1D`
- 单一强调色：coral orange `#D97757`
- 暖灰细线、低对比层级、轻微阴影
- 圆角控制在 `4px` 到 `8px`
- 标题可有 serif/editorial 气质
- UI 正文使用 `Segoe UI` 或系统无衬线
- 代码使用 `Cascadia Code` / `Consolas`

避免：

- pure white、pure black、cold blue 作为主视觉
- 高饱和多色 UI
- 玻璃拟态、强渐变、漂浮光球装饰
- 大量嵌套卡片
- 过度营销化 hero
- 只像普通代码编辑器，而没有学习和可视化特征

## Frontend 设计要求

- 课程列表需要清晰的选中态、进度感和层级。
- 代码输入区要更像专业 editor/workbench，而不是普通表单。
- 右侧 lens tabs 要稳定、可扩展，后续能加入 scope、flow、bioinformatics data flow。
- Syntax structure tree 要有清晰缩进、节点类型、detail、空状态、loading 和 error 状态。
- 交互控件优先使用明确的按钮、tabs、segmented controls、toggles、tooltips。
- 不要用可见说明文字解释 UI 本身如何使用，除非它是必要的空状态或错误状态。

## 验证命令

Frontend 改动后至少运行：

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
```

Backend 或 API contract 相关改动还要运行：

```powershell
cd backend
python -m pytest -v
```

Tauri 壳相关改动可运行：

```powershell
npm.cmd run tauri -- build
```

如果只做设计稿级 frontend 调整，无法完整运行 Tauri build 时，需要在最终说明里写清楚没有运行的命令和原因。

## 提交与说明

完成工作后，最终说明至少包含：

- 改了哪些 UI 区域或模块
- 修改了哪些文件
- 运行了哪些验证命令
- 哪些点留给后续迭代
- 是否触碰了 backend/API/Tauri 边界
