# 学习进度 MVP 设计

## 背景

Python Learning Studio 已经具备课程目录、章节详情、Python 运行、syntax structure、scope 和 execution flow lens。当前缺口是“个人长期学习状态”还没有真正落到本地数据里：`learning_progress` SQLite 表已经存在，但课程列表中的状态仍主要来自 content JSON。

本阶段目标是补齐一个小而稳定的学习进度 MVP，让课程导航能反映真实学习状态，并为后续最近学习、复习、运行历史和更细的学习分析留下接口基础。

## 目标

- 使用 SQLite 作为学习进度的真实来源。
- 支持读取所有章节的本地学习进度。
- 支持更新单个章节的学习状态。
- 让课程列表和章节详情页显示/操作真实进度。
- 保持三栏 workbench 结构，不重构现有 UI。
- 不修改 Tauri 壳，不改变已有 API contract 的语义。

## 非目标

- 不实现运行历史 UI。
- 不统计学习用时、连续学习天数、复习提醒或掌握度评分。
- 不实现账号、同步或云端数据。
- 不改变 content schema；课程 JSON 仍保存课程默认展示文案。
- 不引入新的前端依赖或后端数据库迁移框架。

## 进度状态

本阶段只支持三种状态：

- `not_started`：还没有开始。
- `in_progress`：正在学习。
- `completed`：已完成。

数据库中可以只保存非默认状态。没有记录的章节在 API 层视为 `not_started`。

## Backend 设计

新增 `progress` service，负责所有 SQLite 读写：

- 初始化时复用现有 `initialize_database` 创建的 `learning_progress` 表。
- `list_progress(db_path)` 返回所有已保存进度。
- `get_progress_map(db_path)` 返回以 `course_id/lesson_id` 为 key 的映射，便于课程目录合并。
- `set_lesson_progress(db_path, course_id, lesson_id, status)` 使用 upsert 写入状态，并更新 `updated_at`。

新增 `backend/app/api/progress.py`：

- `GET /api/progress`
- `PUT /api/progress/{course_id}/{lesson_id}`

API 层需要校验：

- `status` 必须是 `not_started`、`in_progress` 或 `completed`。
- `course_id` 和 `lesson_id` 必须存在于 content repository 中。
- 未知课程或章节返回 `404`。

## API Contract

新增类型：

```json
{
  "course_id": "python-basics",
  "lesson_id": "001-getting-started",
  "status": "in_progress",
  "updated_at": "2026-07-08T09:30:00Z"
}
```

`GET /api/progress` 返回：

```json
{
  "items": [
    {
      "course_id": "python-basics",
      "lesson_id": "001-getting-started",
      "status": "completed",
      "updated_at": "2026-07-08T09:30:00Z"
    }
  ]
}
```

`PUT /api/progress/{course_id}/{lesson_id}` 请求：

```json
{
  "status": "completed"
}
```

响应返回更新后的单条记录。

`GET /api/courses` 保持现有结构，不强制新增字段。为了不破坏已有 contract，本阶段前端可以并行调用 `/api/courses` 和 `/api/progress` 后在本地合并显示。后续如果需要把 progress 合并进课程目录，再新增可选字段，而不是改变现有字段含义。

## Frontend 设计

新增 shared API client 方法：

- `fetchLearningProgress()`
- `updateLessonProgress(courseId, lessonId, status)`

新增 shared 类型：

- `LearningProgressStatus`
- `LearningProgressItem`
- `LearningProgressResponse`
- `UpdateLearningProgressRequest`

Workbench 接入方式：

- 首次加载课程时并行拉取 `/api/progress`。
- 用 `course_id/lesson_id` 映射覆盖课程列表的视觉状态。
- 章节详情页显示当前状态，并提供一个主操作按钮：
  - 未开始：`开始学习`
  - 学习中：`标记完成`
  - 已完成：`继续复习`
- 点击章节详情时，如果该章节没有进度记录，可以自动标记为 `in_progress`，但只在用户明确打开详情后触发，避免单纯浏览课程列表产生状态。
- 标记完成后课程列表进度数字立即更新。

UI 文案保持克制，不加入成就、徽章或游戏化反馈。

## 数据流

1. Workbench 加载课程目录。
2. Workbench 加载本地学习进度。
3. 前端用进度映射计算每个 lesson 的展示状态。
4. 用户打开章节详情。
5. 如无记录，前端请求将该章节设为 `in_progress`。
6. 用户点击 `标记完成`。
7. 前端请求更新为 `completed`，成功后更新本地 state。

## 错误处理

- 进度读取失败时，课程仍可显示，只使用 content JSON 的默认状态，并在课程抽屉中显示轻量错误状态。
- 进度更新失败时，不乐观覆盖最终状态；显示错误文案，允许用户重试。
- backend 对未知课程/章节返回 `404`。
- backend 对非法状态返回 `422` 或 FastAPI validation error。

## 测试策略

Backend：

- 测试 `progress` service 可以 upsert 和读取进度。
- 测试 `GET /api/progress` 返回已保存记录。
- 测试 `PUT /api/progress/{course_id}/{lesson_id}` 更新状态。
- 测试未知课程/章节返回 `404`。
- 测试非法状态返回 validation error。

Frontend：

- 测试 Workbench 加载 progress 后课程列表显示完成状态和进度数字。
- 测试打开章节详情会把未开始章节标记为进行中。
- 测试点击 `标记完成` 后更新状态。
- 测试 progress API 失败时课程仍可浏览，并显示错误状态。

验证命令：

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
cd backend
python -m pytest -v
```

如 Windows 临时目录或 pytest cache 被锁，可使用 `.codex-logs` 下的唯一临时目录重跑 backend pytest，但最终说明必须写明原因。

## 边界

- 不触碰 `src-tauri/`。
- 不新增 `package.json` dependency。
- 不重构三栏 workbench。
- 不改变已有 API contract 语义；只新增 progress contract。
- 不改变 content schema。
