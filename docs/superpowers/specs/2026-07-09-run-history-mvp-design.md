# 代码运行历史 MVP 设计

## 背景

Python Learning Studio 现在已经具备课程目录、章节详情、Python 运行、三个 visualization lens，以及本地学习进度。下一块缺口是练习过程本身还没有沉淀下来：用户运行了哪些代码、输出是什么、哪里报错，目前只在输出面板里短暂存在。

`code_run_history` SQLite 表已经存在，但尚未被 API 或前端使用。本阶段目标是补齐一个小而稳定的运行历史 MVP，让每次练习尝试都能被保存，并在 workbench 中以克制方式回看最近记录。

## 目标

- 每次通过 workbench 运行 Python 代码后，保存一条本地运行历史。
- 支持按 lesson 或当前 editor file 查询最近运行记录。
- 在 workbench 输出区域附近显示最近运行历史，帮助复盘尝试过程。
- 保持三栏 workbench，不重构布局。
- 不修改 Tauri，不新增依赖，不改变已有 API contract 语义。

## 非目标

- 不做完整 replay、diff、版本比较或代码恢复确认流。
- 不统计练习得分、通过率、用时或 AI 反馈。
- 不把历史记录同步到云端。
- 不做无限历史管理、搜索、删除或分页。
- 不改变 content schema。

## 数据模型

现有 `code_run_history` 表字段：

- `id`
- `lesson_id`
- `source`
- `stdout`
- `stderr`
- `created_at`

本阶段建议扩展字段：

- `status`：`ok`、`error`、`timeout`、`empty`
- `error_type`：可为空，例如 `RuntimeError`、`Timeout`、`EmptySource`
- `error_message`：可为空，用于保存可展示错误摘要

`lesson_id` 当前可以存 editor file id，例如 `001-getting-started`、`gc-ratio`、`count-motif`。本阶段不强制拆成 `course_id` 和 `lesson_id`，避免过早扩 schema。后续如果需要跨课程统计，再新增字段和迁移策略。

## Backend 设计

新增 `run_history` schema：

- `RunHistoryItem`
- `RunHistoryResponse`

新增 `run_history_repository` service：

- `record_run_history(db_path, lesson_id, source, result)`：保存一次运行结果。
- `list_run_history(db_path, lesson_id=None, limit=5)`：返回最近记录。

扩展 `POST /api/python/run`：

- `PythonRunRequest` 新增可选 `lesson_id`。
- 运行完成后，如果 `lesson_id` 有值，就保存 history。
- 不改变已有响应结构，仍返回 `PythonRunResponse`。
- 空代码也可以保存，便于记录用户点击运行时看到的反馈。

新增 API：

- `GET /api/python/run-history`
- Query：
  - `lesson_id` 可选。
  - `limit` 默认 5，范围 1 到 20。

响应：

```json
{
  "items": [
    {
      "id": 12,
      "lesson_id": "count-motif",
      "status": "ok",
      "source": "print('hello')",
      "stdout": "hello\n",
      "stderr": "",
      "error_type": null,
      "error_message": null,
      "created_at": "2026-07-09 00:30:00"
    }
  ]
}
```

## Frontend 设计

Shared API：

- `runPythonCode` 请求体带上当前 `editorFileId` 作为 `lesson_id`。
- 新增 `fetchRunHistory(lessonId, limit)`。
- 新增 TypeScript 类型：
  - `RunHistoryItem`
  - `RunHistoryResponse`

Workbench 行为：

- 初始化时读取当前 `editorFileId` 的最近运行历史。
- 每次运行结束后重新读取最近历史。
- 切换示例或练习代码时，更新 `editorFileId`，并读取对应历史。
- 输出面板下方显示最近 5 条运行记录。
- 每条记录展示：
  - 状态：成功、报错、超时、空代码。
  - 时间。
  - 输出或错误摘要的第一行。
- 点击历史记录可以把该次 `source` 载回 editor，但不自动运行；这给用户一个轻量“回到这次尝试”的能力。

UI 风格：

- 保持克制、小字号、暖灰边框。
- 不做大卡片堆叠，不做游戏化反馈。
- 如果没有历史，显示必要空状态：“还没有运行记录。”

## 数据流

1. 用户在 editor 中点击运行。
2. 前端调用 `POST /api/python/run`，带上 `source` 和 `lesson_id`。
3. backend 执行代码，生成 `PythonRunResponse`。
4. backend 保存运行历史。
5. 前端展示输出结果。
6. 前端调用 `GET /api/python/run-history?lesson_id=...&limit=5` 刷新最近历史。
7. 用户点击某条历史时，前端把该条 `source` 载回 editor，并把输出面板重置为等待运行。

## 错误处理

- 运行代码失败仍按现有 contract 返回 `200 OK` 和 `status: "error"`。
- 保存 history 失败不应该让运行 API 整体失败；运行结果优先返回。
- 查询 history 失败时，输出面板仍正常显示本次运行结果，并在历史区域显示轻量错误文案。
- 如果历史记录 source 很长，UI 只展示摘要，完整 source 保留在内存响应中供“载回 editor”使用。

## 测试策略

Backend：

- repository 能保存并按时间倒序读取运行历史。
- `POST /api/python/run` 带 `lesson_id` 时保存 history。
- `POST /api/python/run` 不带 `lesson_id` 时保持兼容，不要求保存。
- `GET /api/python/run-history` 支持按 `lesson_id` 和 `limit` 查询。

Frontend：

- `runPythonCode` 会发送 `lesson_id`。
- `fetchRunHistory` 请求正确 URL。
- Workbench 初始加载当前 editor 的历史。
- 运行后刷新历史并显示新记录。
- 点击历史记录会载回 source，但不自动运行。

验证命令：

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
cd backend
python -m pytest -v
git diff --check
```

如 Windows 临时目录或 pytest cache 被锁，可使用 `.codex-logs` 下唯一临时目录重跑 backend pytest，并在最终说明中写明。

## 边界

- 不触碰 `src-tauri/`。
- 不新增 `package.json` dependency。
- 不重构三栏 workbench。
- 不改变已有 API contract 语义；只扩展 `PythonRunRequest` 的可选字段并新增 run-history contract。
- 不改变 content schema。
