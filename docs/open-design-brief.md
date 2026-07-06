# Open Design Brief

## 本轮目标

本轮 Open Design 的目标是细化 Python Learning Studio 的 frontend UI，让当前 MVP 从“可运行框架”走向“可以长期盯着使用的个人学习工作台”。

重点不是新增复杂 backend 能力，而是把已有三栏 workbench 设计得更专业、更清爽、更有学习软件的温度。

## 必读上下文

开始设计前请阅读：

- `AGENTS.md`
- `docs/project-context.md`
- `docs/development.md`
- `docs/contracts/api.md`
- `src/features/workbench/Workbench.tsx`
- `src/features/workbench/Workbench.css`
- `src/features/visualization/SyntaxStructurePanel.tsx`
- `src/styles/tokens.css`
- `src/styles/global.css`

## 信息架构

保留三栏结构：

- 左栏是学习路径：课程、章节、练习、进度。
- 中栏是主要学习和 coding flow：当前课程内容、代码输入、分析按钮、输出或反馈。
- 右栏是 visualization lens：当前显示 syntax structure，后续可以扩展 scope、execution flow、bioinformatics data flow。

三栏应该像专业 IDE 一样稳定，但不要变得冰冷。它应该像一个安静的个人 studio。

## 视觉方向

整体风格：

- 温暖
- 克制
- editorial
- 专业
- 纸感
- personal studio

颜色：

- 背景使用 cream paper `#F5F4EE`
- 主要文字使用 warm charcoal `#1F1E1D`
- 唯一主强调色使用 coral orange `#D97757`
- 边框、次级文字、分割线使用同一套暖灰谱系
- 语义色可以出现，但必须低饱和，不要抢主强调色

字体：

- 标题可以使用 serif 气质的 fallback
- UI 正文使用 `Segoe UI` 或系统无衬线
- 代码使用 `Cascadia Code` / `Consolas`

质感：

- 小圆角，通常 `4px` 到 `8px`
- 细线和底色微差形成层级
- 少量轻阴影
- 避免纯白、纯黑、冷蓝、玻璃感、强渐变、漂浮装饰

## 本轮优先级

### 1. Workbench 容器

让整体界面更像成熟工具：

- 顶部或局部状态栏可以更清晰
- 三栏宽度、留白、分割线和标题层级要稳定
- 适配桌面窗口，不要依赖网页 landing page 逻辑

### 2. 左侧课程导航

把左栏做成真正的学习路径导航：

- 当前课程和章节有清晰选中态
- 章节状态可以有 subtle progress indicator
- 课程项要易扫读，不要卡片堆叠过重

### 3. 中间代码学习区

代码区应该更接近专业 editor：

- 代码输入区域视觉上像 editor surface
- 可以有行号感、toolbar、运行或分析按钮
- 输出区或提示区要有明确状态
- 不要把它做成普通 textarea 表单

### 4. 右侧 Syntax Structure Lens

右侧要让用户看懂代码结构：

- 树结构层级清楚
- 节点类型、label、detail 的视觉权重不同
- `Condition`、`Iterator`、`Body`、`Else` 等 wrapper 要易识别
- loading、empty、syntax error、backend error 状态要成熟
- tabs 要能自然扩展到后续 lens

## 交互边界

本轮可以增加 frontend 层面的轻交互：

- 课程项选中
- lens tab 切换
- 展开/收起树节点
- 按钮 hover/active/disabled 状态
- 空状态和错误状态

本轮不要做：

- 新 backend endpoint
- 真实代码执行 sandbox
- 复杂课程编辑系统
- 生物信息学数据处理 pipeline
- 修改 API contract

## 可修改范围

优先修改：

- `src/features/workbench/`
- `src/features/visualization/`
- `src/styles/`
- `src/app/App.tsx`

谨慎修改：

- `src/shared/api/`

不要修改：

- `backend/`
- `docs/contracts/api.md` 的接口语义
- `src-tauri/`
- dependency 配置

## 验证方式

完成后运行：

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
```

如果无法运行某条命令，最终说明里必须写清楚原因。

## 给 Open Design 的可粘贴任务

```text
请基于当前项目继续细化 Python Learning Studio 的 frontend UI。

本轮只做 frontend UI 和轻交互，不改 backend API contract，不改 Python backend，不改 Tauri 配置。

请保留三栏 workbench：左侧课程导航，中间学习与代码输入，右侧 visualization lens。整体风格遵守 AGENTS.md 和 docs/project-context.md：温暖、克制、editorial、cream paper #F5F4EE、warm charcoal #1F1E1D、单一 coral orange #D97757 强调。界面要像 VS Code 一样专业清爽，但更有个人学习 studio 的温度。

优先优化：
- src/features/workbench/
- src/features/visualization/
- src/styles/

重点完成：
- 更成熟的三栏布局和层级
- 左侧课程导航选中态和进度感
- 中间代码输入区的 editor/workbench 质感
- 右侧 syntax structure tree 的可读性、状态设计和 lens tabs
- loading、empty、syntax error、backend error 状态

完成后运行：
- npm.cmd run typecheck
- npm.cmd run test:frontend -- --run
- npm.cmd run build:web

最终说明请列出修改文件、验证结果、未完成点，以及是否触碰 backend/API/Tauri 边界。
```
