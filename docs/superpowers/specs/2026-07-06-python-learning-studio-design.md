# Python Learning Studio 设计规格

## 摘要

Python Learning Studio 是一个面向 Windows 的个人学习软件，用来帮助用户从零基础学习 Python，逐步进入高级实践，并在未来扩展到 bioinformatics 专题方向。已确认的第一阶段目标是应用框架和 workbench 基础，而不是完整课程体系。

这个应用应该像一个温暖、专业、editorial 的个人学习 studio：足够清爽，可以长期写代码；足够可视化，可以让代码结构变得可理解；足够个人化，可以随着用户学习路径持续演化。

## 目标

- 搭建一个面向 Windows 的 Python 学习桌面应用基础。
- 支持未来 Open Design + Codex CLI 的 frontend 迭代。
- 将 Python code execution 和 code analysis 保留在本地 Python backend。
- 提供接近 VS Code 气质的三栏 learning workbench。
- 通过右侧 visualization lens panel 让代码结构可见。
- 第一阶段实现 syntax structure lens。
- 将暂缓实现的可视化想法记录在本地项目文档中。

## 第一阶段非目标

- 不一次性构建完整的 beginner-to-expert Python 课程。
- 不一次性实现所有 visualization lenses。
- 不实现高级 bioinformatics workflow。
- 不优化多用户、账号、cloud sync 或 marketplace distribution。
- 不把产品做成通用 IDE replacement。

## 用户

主要用户是项目所有者本人：一名正在长期学习 Python 的 bioinformatics 学生。软件需要支持从基础知识到高级实践的学习路径，并最终进入 bioinformatics data analysis 等专业方向。

因为这是个人应用，设计决策应该优先服务用户本人的学习 flow 和审美，而不是抽象的大众产品假设。

## 平台与技术栈

已确认技术栈：

- Tauri 作为 Windows desktop shell
- React + TypeScript 作为 frontend
- Python 作为本地 backend service
- Markdown 和 JSON 存储课程与参考内容
- SQLite 存储个人学习数据

桌面应用应该在启动时自动启动 Python backend。开发阶段可以让 frontend 和 backend 分开运行，以支持 Open Design 和 Codex CLI workflow；但用户最终看到的应用应该像一个整体桌面程序。

## 架构

系统应拆分成以下主要部分：

- Desktop shell：负责 packaging、app startup、本地 process orchestration 和 Windows integration。
- Frontend app：负责 routes、layout、theme、editor UI、visualization panels 和 interaction。
- Python backend：负责 code parsing、未来 code execution、course data access 和 personal data APIs。
- Content files：Markdown/JSON 学习内容，可由 Codex 和后续工具编辑。
- Personal database：SQLite 存储 progress、attempts、run history 和长期学习状态。

Frontend 应通过明确的本地 API contracts 与 backend 通信。Visualization payloads 应保持 JSON-compatible，这样 UI 可以独立于 backend 内部实现继续演化。

## Workbench 布局

已确认第一版布局是三栏 professional workbench：

- 左栏：course path、chapters、exercises 和 learning navigation
- 中栏：code editor、run controls、output 和主要 coding flow
- 右栏：可切换的 code visualization lens panel

中间 editor 应该始终是视觉重心。课程栏负责引导，但不能压过 coding flow。可视化栏负责解释代码结构，但不能让应用变成玩具化教程。

## Visualization Lens Model

右侧面板应该设计成 lens container。一个 lens 是对当前代码的一种聚焦解释。

MVP lens：

- Syntax structure lens

Deferred lenses：

- Scope and variables lens
- Execution flow lens
- Bioinformatics data flow lens
- 未来新增 lens

第一轮 implementation 即使只启用一个 lens，也应该定义 lens interface。这样后续扩展不会推倒重来。

## Syntax Structure Lens

Syntax structure lens 应解析当前 Python editor content，并输出友好的代码结构 outline。

它需要识别：

- imports
- function definitions
- parameters
- assignments
- calls
- expressions
- loops
- conditionals
- return statements

初始行为不应依赖执行用户代码，只做 parsing 和 analysis。这样更安全，也更适合作为第一个 visualization capability。

## 数据模型方向

学习内容使用 Markdown 和 JSON，以便保持可读、可编辑、可版本化。

个人学习状态使用 SQLite，以便长期积累：

- progress
- exercise attempts
- code run history
- error patterns
- review state
- future learning analytics

第一阶段只需要建立存储边界和 minimal schemas，不要过早实现完整 analytics。

## 视觉设计方向

视觉风格是温暖、克制、editorial：

- 暖米色浅背景：`#F5F4EE`
- 暖炭灰深背景：`#1F1E1D`
- coral orange 强调色：`#D97757`
- 暖灰边框和 muted text
- 低对比层级
- 小圆角，一般 4 到 8 px
- serif titles
- Segoe UI 或类似 interface text
- Cascadia Code 或 Consolas 用于 code

避免：

- pure white
- pure black
- cold blue 作为 primary accent
- 高饱和多色 UI
- glassy tech styling
- toy-like beginner tutorial aesthetics

## Open Design 与 Codex 协作

Frontend 应该方便 Open Design 和 Codex CLI 迭代。为此：

- design tokens 进入 source-controlled files。
- UI copy 和 route structure 保持可读。
- backend contracts 明确。
- 避免 visual components 与 backend internals 强耦合。
- 本地项目文档随着决策变化持续更新。

Codex desktop 可以继续负责 backend architecture、specs、plans 和 integration。Open Design 可以基于已建立的 app shell 与 contracts 专注 frontend UI exploration。

## 本地文档要求

仓库必须包含本地 context documents，让未来 Codex 线程不依赖当前聊天窗口也能继续。

必需文档：

- `README.md`
- `docs/project-context.md`
- `docs/backlog/visualization-lenses.md`
- `docs/superpowers/specs/2026-07-06-python-learning-studio-design.md`

暂缓实现的想法应进入 backlog documents，而不是消失在聊天记录中。

## 文档语言规范

项目内 Markdown 文件正文默认使用中文。专业名词、技术栈名称、API 名称、命令、文件路径、schema 字段名和代码标识符可以保留英文。文件名和目录名使用英文。

后续由 `/superpowers` 生成的 specs、plans、backlog 和项目说明也遵守这条规范。

## Implementation 测试策略

Implementation plan 应包含与风险匹配的测试：

- Backend unit tests：验证 Python code 到 syntax structure 的 parsing。
- API contract tests：验证 visualization payloads。
- Frontend component tests：在可行时验证 workbench panels 渲染。
- Basic integration smoke test：验证 backend startup 和 frontend API access。

第一批测试应优先覆盖 syntax parser 和 data contracts，因为它们是后续 visualization lenses 的基础。

## 留给后续阶段的问题

- React frontend 应选择哪个 editor component。
- Tauri、React 和 Python 之间的 local API shape 应如何设计。
- 第一版 runnable milestone 允许多少 Python execution 能力。
- general learning framework 稳定后，bioinformatics content 应如何组织。
- 未来 AI tutor features 应该 local-only、API-backed，还是 optional。

这些问题应在 implementation planning 阶段或后续 spec 中回答，不强行塞进初始设计。
