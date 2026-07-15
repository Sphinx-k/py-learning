# 学习闭环自动完成设计

## 目标

为 Python 基础课程补齐“阅读课程—载入练习—提交检查—看到任务进度—完成本课—进入下一课”的学习闭环。

课程仍然是自由浏览的个人学习路径，不引入强制解锁或游戏化关卡。每课全部任务至少通过一次后自动完成，同时保留现有手动完成入口，兼顾系统反馈与个人学习节奏。

## 范围

- 汇总并展示每课已通过任务数与任务总数。
- 展示每项任务的“未通过”或“已通过”状态。
- 每次练习检查后刷新本课任务进度。
- 本课全部任务通过后自动把章节进度更新为 `completed`。
- 本课完成后停留在当前详情，并提供“进入下一课”操作。
- Python 基础路径最后一课完成后展示整条路径完成反馈。
- 保留手动“标记完成”和课程自由浏览。

本阶段不包含：

- 课程顺序锁定或练习解锁。
- 计分、徽章、连续学习天数等游戏化机制。
- Tauri、Python sidecar 或安装包改动。
- 三栏 workbench 重构。
- 通用 Markdown 渲染能力扩展。

## 完成语义

### 任务完成

任务只要在 `exercise_check_history` 中存在至少一条 `passed = true` 的记录，就视为已通过。

- 后续再次检查失败不会抹掉此前的通过状态。
- 只统计当前课程内容中仍然存在的 task id。
- 已从课程内容中删除的历史任务不参与汇总。

### 章节完成

章节支持两条完成路径：

1. 当前章节所有任务都至少通过一次时，由 backend 自动把学习进度设为 `completed`。
2. 用户仍可通过现有按钮手动把章节标记为 `completed`。

手动完成不伪造任务结果。例如手动完成但尚未通过练习时，界面可以同时显示“本课已完成”和“练习 0 / 2”。

已经完成的章节不会因为后续判题失败而降级。如果章节没有任务，`0 / 0` 不触发自动完成，只能由用户手动完成。

## API contract

新增只读接口：

`GET /api/exercises/lesson-status?course_id={course_id}&lesson_id={lesson_id}`

Response：

```json
{
  "course_id": "python-basics",
  "lesson_id": "001-getting-started",
  "passed_tasks": 1,
  "total_tasks": 2,
  "all_tasks_passed": false,
  "tasks": [
    {
      "task_id": "change-greeting",
      "passed": true
    },
    {
      "task_id": "run-note",
      "passed": false
    }
  ]
}
```

字段语义：

- `passed_tasks`：当前章节中至少通过一次的任务数。
- `total_tasks`：当前章节在课程内容中定义的任务总数。
- `all_tasks_passed`：仅当 `total_tasks > 0` 且所有当前任务均已通过时为 `true`。
- `tasks`：按课程内容中的任务顺序返回状态，便于 frontend 对应到现有任务列表。

未知课程或章节返回 `404`。该接口不修改状态；自动完成发生在练习检查的 backend 写入流程中。

这是新增 contract，不改变 `GET /api/progress`、`PUT /api/progress/{course_id}/{lesson_id}`、`POST /api/exercises/check` 或历史查询接口的既有语义。

## Backend 设计

### 状态汇总

新增独立的 lesson exercise status 服务：

1. 从课程内容读取当前章节及其 task id 列表。
2. 从 `exercise_check_history` 查询这些 task id 中存在成功记录的任务。
3. 按课程任务顺序组装状态响应。
4. 使用显式规则计算 `all_tasks_passed`，避免空任务集合被视为完成。

查询逻辑属于 backend 学习数据层，frontend 不直接拼接多次历史请求，也不复制完成规则。

### 判题后的自动完成

`POST /api/exercises/check` 保持当前响应结构。Backend 在得到检查结果后：

1. 保存本次检查历史。
2. 如果本次检查通过，重新汇总当前章节的全部任务状态。
3. 如果所有当前任务均已通过，把章节学习进度设为 `completed`。
4. 如果尚未全部通过，沿用现有行为：仅在章节尚未开始时更新为 `in_progress`。

历史写入与学习状态同步应由同一个 backend 用例协调，避免 frontend 发起第二个写请求。状态同步失败时不得向 frontend 声称自动完成成功；之后再次成功判题时应能够重新执行汇总。

### 数据库范围

本阶段复用现有 `exercise_check_history` 和 `learning_progress` 表，不新增 task progress 表，不进行数据库迁移。检查历史是任务是否曾经通过的事实来源，学习进度表继续保存章节级状态。

## Frontend 设计

### 数据读取

在 `src/shared/api/` 增加 lesson status 类型与读取函数。Workbench 在以下时机读取状态：

- 打开章节详情并获得 lesson detail 后。
- 完成一次练习检查后。

Frontend 用 `(course_id, lesson_id)` 识别当前状态，避免章节切换时显示上一课的数据。加载、成功和错误状态分别处理。

### 课程详情展示

在章节状态区域增加一条低对比、紧凑的练习进度：

`练习进度 1 / 2`

每个现有任务区域显示小型状态标记：

- `未通过`
- `已通过`

状态标记和细进度线使用现有 warm neutral 与 coral token，不新增高饱和颜色或嵌套卡片。

如果 lesson status 暂时无法读取，显示轻量错误提示，但不阻止正文阅读、示例载入、练习载入、判题或手动完成。

### 完成后的衔接

章节进度变成 `completed` 后，页面停留在当前章节详情：

- 显示明确但克制的“本课完成”反馈。
- 如果存在下一课，显示“进入下一课 →”按钮。
- 点击后打开下一课详情；现有逻辑会把未开始的下一课标记为 `in_progress`。
- 如果当前是 Python 基础路径最后一课，显示“Python 基础路径已完成”，不显示下一课按钮。

下一课仅由当前 course section 中的 lesson 顺序决定。课程列表继续允许自由打开任意章节，不增加锁定、禁用或隐藏状态。

## 错误处理

- 未知课程或章节：lesson status API 返回 `404`。
- 状态读取失败：课程详情保留可用，frontend 显示轻量错误并允许后续重新打开或判题时重试。
- 判题失败：沿用现有练习反馈，不更新任务通过状态。
- 判题请求或自动完成同步失败：展示现有请求错误，不提前显示自动完成成功。
- 后续失败记录：不回退已经通过的任务，也不降级已经完成的章节。

## 测试策略

### Backend

- 新章节状态返回 `0 / 2`。
- 单个任务通过后返回 `1 / 2`。
- 所有任务分别通过后返回 `2 / 2` 和 `all_tasks_passed = true`。
- 任务通过后再次失败仍保持已通过。
- 历史中的旧 task id 不计入当前课程状态。
- 无任务章节不自动完成。
- 最后一项任务通过后章节自动更新为 `completed`。
- 部分任务通过时仅把未开始章节更新为 `in_progress`。
- 手动完成的章节不会被后续检查降级。
- 未知课程或章节返回 `404`。

### Frontend

- 打开章节时读取并展示练习进度。
- 每项任务显示正确的通过状态。
- 判题后刷新 lesson status。
- 全部任务通过后显示“本课完成”和“进入下一课”。
- 手动完成但练习未完成时同时展示两种真实状态。
- 点击“进入下一课”打开正确的下一章节。
- 最后一课完成后显示路径完成反馈。
- lesson status API 失败不破坏课程阅读和现有练习操作。

### 完整验证

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
cd backend
python -m pytest -v
```

## 协作边界

本阶段会涉及 `backend/`、`docs/contracts/api.md`、`src/shared/api/` 与现有 Workbench 的集成链路，属于 Codex desktop 的主要职责范围。Frontend 改动限定为课程详情中的状态展示和下一课衔接，不重构三栏 workbench。

不修改 `src-tauri/`、Tauri 配置或 package dependencies。
