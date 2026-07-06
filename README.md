# Python Learning Studio

Python Learning Studio 是一个面向 Windows 的个人 Python 学习软件。它的目标是帮助项目所有者从零基础学习 Python，逐步走到高级实践，并在后续进入生物信息学等细分方向。

这个项目不是面向大众市场的通用产品，而是一个长期迭代的个人学习工作台。主要用户就是项目所有者本人：一名希望把 Python 学扎实、并用于生物信息学学习和研究的学生。

## 当前方向

- 桌面外壳：Tauri
- 前端：React + TypeScript
- 后端：本地 Python service，由桌面应用自动启动
- 存储：课程内容使用 Markdown/JSON，个人学习数据使用 SQLite
- 第一版工作区：三栏专业工作台
- 第一版可视化目标：syntax structure lens
- 视觉风格：温暖、克制、editorial，暖灰底色，coral orange 强调色

## 产品形态

第一版产品形态是一个接近 VS Code 气质的学习工作台：

- 左栏：课程路径、章节、练习和个人学习导航
- 中栏：代码编辑器、运行控制和输出结果
- 右栏：可切换的 visualization lens 面板

右侧面板不是单一图表，而是用于承载多个“代码理解镜头”的容器。MVP 先实现 syntax structure lens，其它 lens 进入 backlog。

## MVP 范围

第一阶段要先搭好应用框架，而不是一次性做完整学习宇宙。

包含：

- Tauri + React + TypeScript 前端外壳
- 自动管理的本地 Python backend
- 清晰的 frontend/backend contract，方便后续 Open Design 和 Codex CLI 协作
- 暖色 editorial design tokens
- 三栏 workbench route
- 课程/content data model 占位
- SQLite 个人学习数据基础
- syntax structure visualization interface
- 未来 Codex 线程可以读取的本地项目文档

暂不包含：

- 完整 Python 课程体系
- 深度 interactive execution tracing
- variable/scope visualization
- bioinformatics pipeline visualization
- AI tutor 行为
- production installer polish

## 文档入口

未来继续开发时，优先阅读这些文件：

- `docs/project-context.md`
- `docs/contracts/api.md`
- `docs/development.md`
- `docs/backlog/visualization-lenses.md`
- `docs/superpowers/specs/2026-07-06-python-learning-studio-design.md`

## 协作说明

前端需要保持对 Open Design 和 Codex CLI 友好。后端、架构、数据契约和项目文档主要由 Codex desktop 维护。共享的 contracts、design tokens 和本地文档都应该进入仓库，这样未来不依赖同一个聊天窗口也能继续开发。

## 文档语言规范

项目内 Markdown 文件正文默认使用中文。专业名词、技术栈名称、API 名称、命令、文件路径、schema 字段名和代码标识符可以保留英文。文件名和目录名使用英文。
