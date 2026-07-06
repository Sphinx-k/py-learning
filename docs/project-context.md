# 项目上下文

## 用户

这个软件的用户就是项目所有者本人。用户希望拥有一个个人 Windows 软件，用来从零基础学习 Python，一直学习到高级实践，并最终进入自己选择的细分方向继续钻研。

用户是生物信息学专业学生，所以软件后续需要有专门面向 bioinformatics 的学习路径、示例、数据处理 workflow 和可视化工具。

这个软件不需要为大众市场做抽象优化。它应该优先服务一个人的长期学习、审美偏好和迭代速度。

## 产品意图

产品要让 Python 学习变得专业、鲜活、可观察。它要避免常见编程教程的问题：大量被动阅读加一个普通代码框。用户应该能在软件里写代码，并看到围绕这段代码展开的结构解释。

软件不应该像一个玩具化的新手教程，而应该像一个安静的个人 studio。核心气质是：

- 像 VS Code 一样专业、清爽
- 比典型 developer tool 更温暖、更 editorial
- 重点是学习和理解，而不只是编辑文件
- 足够可视化，让代码关系清楚可见

## 已确认技术方向

已确认技术栈：

- Tauri 桌面外壳，目标平台优先 Windows
- React + TypeScript 前端
- 本地 Python backend service
- Python backend 在应用启动时自动启动
- Markdown/JSON 存储课程和参考内容
- SQLite 存储个人学习数据

选择这套技术栈的原因：它既保留了 Open Design 和 Codex CLI 迭代前端的便利，也让代码执行、AST 分析和后续 bioinformatics 能力留在 Python 生态内。

## 协作模式

Codex desktop 主要负责 backend 设计、架构、contracts、项目文档和集成。Open Design 可以调用 Codex CLI 迭代 frontend UI。为了支持这种分工：

- design tokens 应该进入版本管理。
- backend API contract 应该清晰、稳定、可读。
- 课程 schema 和 visualization payload 应该是明确的 JSON-compatible model。
- 项目文档要记录关键决策，让未来新线程可以从本地文件恢复上下文。

## 已确认工作台方向

第一版工作区采用三栏 workbench：

- 左栏：课程路径、章节、练习和学习导航
- 中栏：代码编辑器、运行控制、输出结果和主要 coding flow
- 右栏：可切换的 visualization lens 面板

选择这个布局，是因为它能保留专业 IDE 的中心编辑体验，同时给课程引导和可视化解释各自稳定的位置。

## 可视化方向

右侧 visualization panel 应该是一个 lens container。一个 lens 就是一种理解代码的角度。

MVP lens 是 syntax structure lens。它应该展示当前 Python 代码的结构，例如 function、parameter、assignment、loop、conditional、call、expression、return statement 等。

以下 lens 暂缓实现，但必须进入 backlog：

- scope and variables lens
- execution flow lens
- bioinformatics data flow lens
- 未来继续提出的新 lens

## 视觉风格

视觉身份是温暖、克制、editorial：

- 浅色背景：cream paper `#F5F4EE`
- 深色背景：warm charcoal `#1F1E1D`
- 单一强调色：coral orange `#D97757`
- 避免 pure white、pure black、cold blue 和高饱和多色 UI
- 使用暖灰边框、轻微阴影、小圆角和克制层级
- 标题可使用 serif 字体
- UI 正文使用 Segoe UI 或类似系统字体
- 代码使用 Cascadia Code 或 Consolas

关键词：

- 温暖
- 柔和
- 纸感
- 专业
- editorial
- personal studio
- human tool，而不是 cold tech product

## 第一阶段原则

第一阶段要搭地基，不要过早填满功能：

- 建立项目结构
- 建立开发 workflow
- 建立 frontend/backend 边界
- 建立本地数据基础
- 建立 workbench shell
- 建立 visualization lens interface
- 只实现第一个 syntax structure lens

第一轮 implementation 不要试图完成整个课程体系、所有可视化能力或高级 bioinformatics workflow。

## 文档语言规范

项目内 Markdown 文件正文默认使用中文。专业名词、技术栈名称、API 名称、命令、文件路径、schema 字段名和代码标识符可以保留英文。文件名和目录名使用英文。
