# 练习检查 MVP 设计

## 背景

Python Learning Studio 已经具备课程目录、章节详情、代码运行、运行历史和学习进度。当前练习仍停留在“载入 starter code 并运行”的阶段，用户能看到 stdout/stderr，但无法获得面向任务目标的基础反馈。

课程 task 已经有 `checks` 字段，但目前为空且没有 contract 语义。本阶段目标是把它补成一个小而稳定的练习检查 MVP：用户在 workbench 中载入练习、修改代码后，可以显式点击检查，得到清晰的通过/未通过结果和下一步提示。

## 目标

- 新增独立练习检查 API，不改变已有 Python Run、Run History、Progress contract 语义。
- 为现有 `change-greeting` task 增加最小可执行检查。
- 在 workbench 中只对当前来源为“练习”的代码显示检查入口和反馈。
- 检查结果提供逐项状态、整体状态和一句学习反馈。
- 保持三栏 workbench，不重构布局。
- 不修改 Tauri，不新增前后端依赖。

## 非目标

- 不做 AI 批改、自然语言代码点评或复杂评分。
- 不自动标记课程完成。
- 不把检查结果写入 SQLite 历史。
- 不支持隐藏测试、批量测试、参数化测试 DSL 或沙箱权限扩展。
- 不为所有课程一次性补齐检查；只为当前 MVP task 补一个样例。

## Content Schema

`LessonTask.checks` 从空字符串列表扩展为结构化检查列表。MVP 支持一种检查类型：

```json
{
  "id": "returns-sample-name",
  "title": "返回值包含 sample 名称",
  "kind": "python_assertion",
  "code": "assert 'BioSample-01' in hello_sample('BioSample-01')",
  "feedback": "确认函数返回值里保留传入的 sample 名称。"
}
```

字段：

- `id`：task 内唯一。
- `title`：UI 中展示的检查项名称。
- `kind`：MVP 只支持 `python_assertion`。
- `code`：追加在用户 source 后执行的断言代码。
- `feedback`：该检查未通过时的学习提示。

保持 `checks` 字段名不变，但将元素从 string 变成 object。这是 content schema 的新增语义，需要同步 backend schema、frontend 类型和 API contract。

## Backend 设计

新增 schema：

- `ExerciseCheckRequest`
- `ExerciseCheckResult`
- `ExerciseCheckResponse`

新增 service：`exercise_checker`

- 根据 `course_id`、`lesson_id`、`task_id` 从 content repository 读取 task。
- 对每个 `python_assertion` check，组合：
  - 用户提交的 `source`
  - 一个空行
  - check 的 `code`
- 复用现有 `run_python_source` 执行组合后的代码。
- 逐项返回：
  - `id`
  - `title`
  - `passed`
  - `message`
- 所有检查通过时，整体 `passed = true`。

新增 API：

- `POST /api/exercises/check`

Request：

```json
{
  "course_id": "python-basics",
  "lesson_id": "001-getting-started",
  "task_id": "change-greeting",
  "source": "def hello_sample(sample_name):\n    return f\"Hello, {sample_name}\"\n"
}
```

Response：

```json
{
  "passed": true,
  "summary": "练习检查通过。",
  "results": [
    {
      "id": "returns-sample-name",
      "title": "返回值包含 sample 名称",
      "passed": true,
      "message": "通过"
    }
  ]
}
```

未知课程、章节或任务返回 `404`。不支持的 `kind` 返回该检查未通过，并给出可展示 message，不让整个 API 崩溃。

## Frontend 设计

Shared API：

- 新增 `checkExercise(request)`。
- 新增 TypeScript 类型：
  - `ExerciseCheckRequest`
  - `ExerciseCheckResult`
  - `ExerciseCheckResponse`
  - `LessonTaskCheck`

Workbench 状态：

- 载入练习时记录当前 task 上下文：`course_id`、`lesson_id`、`task_id`。
- 编辑器来源不是 `task` 时，不显示检查入口。
- 用户修改代码后，清空旧检查结果，避免旧反馈误导当前代码。
- 点击“检查练习”后调用 `/api/exercises/check`。
- 检查请求期间按钮显示检查中状态，避免重复提交。
- API 失败时显示轻量错误状态。

UI：

- 在输出区域附近增加一个克制的“练习反馈”模块。
- 只显示必要信息：
  - 当前状态：待检查、检查中、通过、需要调整、检查失败。
  - 一句 summary。
  - 每个检查项的标题和 message。
- 不使用游戏化徽章，不新增大面积卡片，不改变三栏 workbench。

## 数据流

1. 用户打开课程 drawer，进入章节详情。
2. 用户点击 `载入练习`。
3. Workbench 写入 starter code，并记录 task context。
4. 用户修改代码。
5. 用户点击 `检查练习`。
6. 前端调用 `POST /api/exercises/check`。
7. backend 从 content 读取 task checks，逐项执行 assertion。
8. 前端展示整体结果和逐项反馈。

## 错误处理

- 空代码按检查未通过处理，反馈“先写一点代码再检查。”。
- 用户代码语法错误或运行错误时，对应检查未通过，message 使用 stderr 或错误摘要。
- 单个检查失败不阻止后续检查继续运行。
- API 层未知课程、章节或任务返回 `404`。
- 前端请求失败时，不清空用户代码，只展示错误文案。

## 测试策略

Backend：

- content repository 能找到指定 task。
- `POST /api/exercises/check` 对正确代码返回通过。
- 错误代码返回未通过，并包含检查项反馈。
- 未知 task 返回 `404`。

Frontend：

- `checkExercise` 发送正确 request。
- Workbench 载入练习后显示检查入口。
- 点击检查后展示通过反馈。
- 修改代码后清空旧检查反馈。
- 检查 API 失败时显示错误状态。

验证命令：

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
cd backend
python -m pytest -v
git diff --check
```

## 边界

- 触碰 `backend/`、`content/`、`docs/contracts/api.md`、`src/shared/api/` 和 `src/features/workbench/`。
- 不触碰 `src-tauri/`。
- 不新增 `package.json` dependency。
- 不重构三栏 workbench。
- 不改变已有 API contract 语义；只新增 exercise check contract，并为 task `checks` 增加结构化语义。
