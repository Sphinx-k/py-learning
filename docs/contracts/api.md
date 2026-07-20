# API Contracts

本文档记录 frontend 与本地 Python backend 的第一版 contract。

## Base URL

开发态默认：

`http://127.0.0.1:8765`

## Health

`GET /health`

Response：

```json
{
  "status": "ok",
  "service": "python-learning-studio-backend"
}
```

## Syntax Structure Lens

`POST /api/visualizations/syntax-structure`

开发态允许来自 `http://127.0.0.1:5173` 与 `http://localhost:5173` 的 CORS 请求，用于 Vite frontend 调用本地 backend。

Request：

```json
{
  "source": "def hello(name):\n    return name"
}
```

Response：

```json
{
  "lens": "syntax-structure",
  "root": {
    "id": "module",
    "kind": "Module",
    "label": "module",
    "detail": null,
    "span": null,
    "children": [
      {
        "id": "module.0",
        "kind": "FunctionDef",
        "label": "function hello",
        "detail": null,
        "span": {
          "start_line": 1,
          "start_col": 0,
          "end_line": 2,
          "end_col": 15
        },
        "children": [
          {
            "id": "module.0.0",
            "kind": "arguments",
            "label": "arguments",
            "detail": null,
            "span": null,
            "children": [
              {
                "id": "module.0.0.0",
                "kind": "arg",
                "label": "argument name",
                "detail": null,
                "span": {
                  "start_line": 1,
                  "start_col": 10,
                  "end_line": 1,
                  "end_col": 14
                },
                "children": []
              }
            ]
          },
          {
            "id": "module.0.1",
            "kind": "Return",
            "label": "return",
            "detail": "name",
            "span": {
              "start_line": 2,
              "start_col": 4,
              "end_line": 2,
              "end_col": 15
            },
            "children": []
          }
        ]
      }
    ]
  },
  "errors": []
}
```

语法错误仍返回 `200 OK`，因为 backend 已经成功解析请求并生成了可展示的错误 payload。此时 `root` 保持为 `Module`，`errors[]` 包含 Python parser 返回的错误位置。

```json
{
  "lens": "syntax-structure",
  "root": {
    "id": "module",
    "kind": "Module",
    "label": "module",
    "detail": null,
    "span": null,
    "children": []
  },
  "errors": [
    {
      "message": "invalid syntax",
      "line": 1,
      "offset": 12
    }
  ]
}
```

HTTP 非 `2xx` 表示 backend 请求失败、服务不可用或 contract 错误。Frontend 应展示 backend error 状态，而不是把它当成 Python 语法错误。

## Scope Lens

`POST /api/visualizations/scope`

返回当前 Python 代码的静态作用域信息。此接口不运行代码，只基于 Python AST 提取 module/function scope、函数参数、赋值目标、import 名称、for 循环变量和基础引用，用于右侧 `作用域` lens。

Request：

```json
{
  "source": "def hello(name):\n    message = name\n    return message"
}
```

Response：

```json
{
  "lens": "scope",
  "scopes": [
    {
      "id": "module",
      "kind": "module",
      "name": "module",
      "span": null,
      "symbols": []
    },
    {
      "id": "function.hello",
      "kind": "function",
      "name": "hello",
      "span": {
        "start_line": 1,
        "start_col": 0,
        "end_line": 3,
        "end_col": 18
      },
      "symbols": [
        {
          "name": "name",
          "role": "parameter",
          "span": {
            "start_line": 1,
            "start_col": 10,
            "end_line": 1,
            "end_col": 14
          },
          "detail": null
        },
        {
          "name": "message",
          "role": "assignment",
          "span": {
            "start_line": 2,
            "start_col": 4,
            "end_line": 2,
            "end_col": 11
          },
          "detail": null
        },
        {
          "name": "message",
          "role": "reference",
          "span": {
            "start_line": 3,
            "start_col": 11,
            "end_line": 3,
            "end_col": 18
          },
          "detail": null
        }
      ]
    }
  ],
  "errors": []
}
```

`role` 当前可以是：

- `parameter`：函数参数。
- `assignment`：赋值目标。
- `import`：`import` 或 `from ... import ...` 引入的名称，`detail` 保留原始模块路径。
- `loop_variable`：`for` 循环目标变量。
- `reference`：读取某个名称的位置。

语法错误仍返回 `200 OK` 和可展示的错误 payload，`scopes` 至少包含空的 `module` scope。

```json
{
  "lens": "scope",
  "scopes": [
    {
      "id": "module",
      "kind": "module",
      "name": "module",
      "span": null,
      "symbols": []
    }
  ],
  "errors": [
    {
      "message": "invalid syntax",
      "line": 1,
      "offset": 12
    }
  ]
}
```

HTTP 非 `2xx` 表示 backend 请求失败、服务不可用或 contract 层错误。Frontend 应展示 backend error 状态，而不是把它当作 Python 作用域分析结果。

## Execution Flow Lens

`POST /api/visualizations/execution-flow`

返回当前 Python 代码的静态执行流步骤。此接口不运行代码，只基于 Python AST 按源码顺序提取函数定义、赋值、条件分支、模式匹配、循环、上下文管理、异常处理、返回、抛出异常、循环控制、独立函数调用、import 和普通表达式，用于右侧 `执行流` lens。`depth` 表示步骤在函数体、条件体、模式分支、循环体、上下文管理体或异常处理体中的嵌套层级，frontend 可用它做缩进。

Request：

```json
{
  "source": "def hello(name):\n    message = name\n    return message"
}
```

Response：

```json
{
  "lens": "execution-flow",
  "steps": [
    {
      "id": "step.0",
      "order": 1,
      "kind": "function",
      "label": "define function hello",
      "detail": "hello(name)",
      "depth": 0,
      "span": {
        "start_line": 1,
        "start_col": 0,
        "end_line": 3,
        "end_col": 18
      }
    },
    {
      "id": "step.1",
      "order": 2,
      "kind": "assignment",
      "label": "assign message",
      "detail": "name",
      "depth": 1,
      "span": {
        "start_line": 2,
        "start_col": 4,
        "end_line": 2,
        "end_col": 18
      }
    },
    {
      "id": "step.2",
      "order": 3,
      "kind": "return",
      "label": "return message",
      "detail": null,
      "depth": 1,
      "span": {
        "start_line": 3,
        "start_col": 4,
        "end_line": 3,
        "end_col": 18
      }
    }
  ],
  "errors": []
}
```

`kind` 当前可以是：

- `function`：函数定义；静态 lens 会继续展开函数体中的步骤，但这不表示函数体已经被运行。
- `assignment`：赋值或更新赋值。
- `branch`：`if` 条件分支。
- `loop`：`for` 或 `while` 循环。
- `return`：返回语句。
- `call`：独立表达式中的函数调用，例如 `print(value)`。
- `context`：`with` 或 `async with` 上下文管理语句。
- `exception`：`try`、`except`、`else` 或 `finally` 异常处理结构节点。
- `import`：`import` 或 `from ... import ...`。
- `loop_control`：`break` 或 `continue` 循环控制语句。
- `match`：`match subject` 模式匹配语句。
- `case`：`case pattern` 分支；`span` 使用该 case body 的第一条语句位置。
- `raise`：`raise` 抛出异常语句。
- `expression`：其他独立表达式。

注意：`execution-flow` 是静态学习镜头。它会展示函数体、分支体、模式分支、循环体和异常处理体中的结构步骤，但不会判断某次运行实际进入了哪个分支、循环执行了几次，或是否真的抛出了异常。

语法错误仍返回 `200 OK` 和可展示的错误 payload，`steps` 为空。

```json
{
  "lens": "execution-flow",
  "steps": [],
  "errors": [
    {
      "message": "invalid syntax",
      "line": 1,
      "offset": 12
    }
  ]
}
```

HTTP 非 `2xx` 表示 backend 请求失败、服务不可用或 contract 层错误。Frontend 应展示 backend error 状态，而不是把它当作 Python 执行流分析结果。

## Course Catalog

`GET /api/courses`

返回课程分区和章节卡片元数据。此接口只用于课程抽屉浏览，不返回 `source` 或 `starter_code`，避免浏览课程详情时意外替换中间代码编辑器。

Response：

```json
{
  "sections": [
    {
      "id": "python-basics",
      "label": "Python 基础",
      "title": "Python 基础路径",
      "summary": "从可运行的小函数开始，把代码结构、变量和调试习惯放在同一个工作台里理解。",
      "progress_label": "基础路径",
      "lessons": [
        {
          "id": "001-getting-started",
          "title": "第一段 Python 代码",
          "meta": "当前 · 8 分钟",
          "status": "正在学习",
          "summary": "用一个小函数观察函数、参数、返回值和表达式结构。"
        }
      ]
    }
  ]
}
```

## Lesson Detail

`GET /api/courses/{course_id}/lessons/{lesson_id}`

返回某个章节的教程正文、示例代码和任务框架。Frontend 可以在左侧课程栏内部展示 `body_markdown`、`examples` 和 `tasks`。只有未来加入明确的“载入到练习区”动作时，才应把 `source` 或 `starter_code` 写入中间代码编辑器。

Response：

```json
{
  "course_id": "python-basics",
  "id": "001-getting-started",
  "title": "第一段 Python 代码",
  "body_markdown": "# 第一段 Python 代码\n\n...",
  "examples": [
    {
      "id": "hello-function",
      "title": "Hello 函数",
      "source": "def hello(name):\n    return f\"Hello, {name}\"\n"
    }
  ],
  "tasks": [
    {
      "id": "change-greeting",
      "title": "改写问候语",
      "prompt": "把函数改成返回包含 sample 名称的问候语。",
      "starter_code": "def hello_sample(sample_name):\n    return f\"Hello, {sample_name}\"\n",
      "checks": [
        {
          "id": "returns-sample-name",
          "title": "返回值包含 sample 名称",
          "kind": "python_assertion",
          "code": "assert 'BioSample-01' in hello_sample('BioSample-01')",
          "feedback": "确认函数返回值里保留传入的 sample 名称。"
        }
      ]
    }
  ]
}
```

`tasks[].checks` 当前支持结构化检查对象：

- `id`：task 内唯一。
- `title`：检查项展示名称。
- `kind`：当前只支持 `python_assertion`。
- `code`：追加在用户代码之后执行的 Python assertion。
- `feedback`：该检查未通过时展示给用户的学习提示。

未知课程或章节返回 `404`。

## Exercise Check

`POST /api/exercises/check`

根据课程内容中对应 task 的 `checks` 检查当前代码。此接口会同时将本次检查结果写入 `exercise_check_history` 表，供后续查询历史；如果所有检查通过且当前 lesson 进度为 `not_started`，会自动将进度标记为 `in_progress`。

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

未通过时仍返回 `200 OK`，并在 `results[].passed` 和 `summary` 中给出可展示反馈：

```json
{
  "passed": false,
  "summary": "还有 1 项需要调整。",
  "results": [
    {
      "id": "returns-sample-name",
      "title": "返回值包含 sample 名称",
      "passed": false,
      "message": "确认函数返回值里保留传入的 sample 名称。"
    }
  ]
}
```

未知课程、章节或任务返回 `404`。HTTP 非 `2xx` 表示请求格式、服务可用性或 contract 层错误。

## Exercise Check History

`GET /api/exercises/check-history?course_id=python-basics&lesson_id=001-getting-started&task_id=change-greeting&limit=5`

Query（全部必填）：

- `course_id`：课程标识。
- `lesson_id`：章节标识。
- `task_id`：任务标识。
- `limit`：可选，默认 `5`，范围 `1` 到 `20`。

Response：

```json
{
  "items": [
    {
      "task_id": "change-greeting",
      "course_id": "python-basics",
      "lesson_id": "001-getting-started",
      "passed": true,
      "summary": "练习检查通过。",
      "source": "def hello_sample(sample_name):\n    return f\"Hello, {sample_name}\"\n",
      "results": [
        {
          "id": "returns-sample-name",
          "title": "返回值包含 sample 名称",
          "passed": true,
          "message": "通过"
        }
      ],
      "checked_at": "2026-07-09 12:30:00"
    }
  ]
}
```

`items` 按最近检查倒序排列，每条记录包含当时的 `source` 和完整 `results`。前端可直接渲染最近检查的通过/失败明细。

未知课程、章节或任务返回 `404`。

## Lesson Exercise Status

`GET /api/exercises/lesson-status?course_id=python-basics&lesson_id=001-getting-started`

返回当前章节中每个练习是否至少通过过一次：

```json
{
  "course_id": "python-basics",
  "lesson_id": "001-getting-started",
  "passed_tasks": 1,
  "total_tasks": 2,
  "all_tasks_passed": false,
  "tasks": [
    { "task_id": "change-greeting", "passed": true },
    { "task_id": "run-note", "passed": false }
  ]
}
```

- task 历史上至少出现一次成功记录即为已通过，后续失败不回退。
- 只统计当前 lesson detail 中存在的 task id。
- `total_tasks` 为 `0` 时，`all_tasks_passed` 为 `false`。
- 全部任务通过后的章节自动完成由 `POST /api/exercises/check` 的 backend 写入流程负责；本接口只读。
- 未知课程或章节返回 `404`。

## Python Run

`POST /api/python/run`

Request：

```json
{
  "source": "print('hello')",
  "stdin": "",
  "timeout_seconds": 3,
  "lesson_id": "001-getting-started"
}
```

`lesson_id` 可选。Workbench 传入当前 editor file id 时，backend 会把本次运行结果保存到本地运行历史；未传入时保持旧行为，只返回运行结果。

Response：

```json
{
  "status": "ok",
  "stdout": "hello\n",
  "stderr": "",
  "error": null
}
```

`status` 可以是：

- `ok`：代码运行成功。
- `empty`：`source` 为空或只有空白字符。
- `error`：Python 进程返回非零退出码，`stderr` 保留 traceback 或解释器错误。
- `timeout`：运行超过 `timeout_seconds`。

运行失败仍返回 `200 OK`，因为 backend 成功完成了运行请求并返回了可展示的运行结果。HTTP 非 `2xx` 表示请求格式、服务可用性或 contract 层错误。

## Exercise Draft

练习草稿以 `course_id + lesson_id + task_id` 作为唯一身份，避免不同课程、章节或 task 互相覆盖。草稿缺失是正常状态，读取接口仍返回 `200 OK`，并以 `source: null` 表示；空字符串草稿使用 `source: ""`，两者语义不同。

### Read Exercise Draft

`GET /api/exercises/draft?course_id=python-basics&lesson_id=001-getting-started&task_id=change-greeting`

Response：

```json
{
  "course_id": "python-basics",
  "lesson_id": "001-getting-started",
  "task_id": "change-greeting",
  "source": "def hello_sample(sample_name):\n    return sample_name\n",
  "updated_at": "2026-07-20 10:00:00"
}
```

没有已保存草稿时：

```json
{
  "course_id": "python-basics",
  "lesson_id": "001-getting-started",
  "task_id": "change-greeting",
  "source": null,
  "updated_at": null
}
```

### Save Exercise Draft

`PUT /api/exercises/draft`

Request：

```json
{
  "course_id": "python-basics",
  "lesson_id": "001-getting-started",
  "task_id": "change-greeting",
  "source": "def hello_sample(sample_name):\n    return sample_name\n"
}
```

Response 与读取到的已保存草稿结构相同。相同 identity 再次保存时覆盖原草稿。

### Delete Exercise Draft

`DELETE /api/exercises/draft?course_id=python-basics&lesson_id=001-getting-started&task_id=change-greeting`

删除后返回同一 identity，`source` 与 `updated_at` 均为 `null`。Frontend 使用 Lesson Detail 已有的 `starter_code` 恢复编辑器，因此此接口不复制 content schema 中的 starter code。

以上三个接口在 course、lesson 或 task 不存在时返回 `404 Not Found`。

## Run History

`GET /api/python/run-history?lesson_id=001-getting-started&limit=5`

Query：

- `lesson_id`：可选。传入时只返回该 editor file 的运行历史。
- `limit`：可选，默认 `5`，范围 `1` 到 `20`。

Response：

```json
{
  "items": [
    {
      "id": 1,
      "lesson_id": "001-getting-started",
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

`items` 按最近运行倒序排列。`status` 与 Python Run 的 `status` 保持一致。`error_type` 和 `error_message` 在没有错误时为 `null`。
## Learning Progress

学习进度接口使用本地 SQLite 保存个人章节状态。课程内容仍来自 `content/`，学习进度是用户数据，不写回课程 JSON。

状态值：

- `not_started`：尚未开始。
- `in_progress`：正在学习。
- `completed`：已完成。

### List Progress

`GET /api/progress`

Response：

```json
{
  "items": [
    {
      "course_id": "python-basics",
      "lesson_id": "001-getting-started",
      "status": "completed",
      "updated_at": "2026-07-08 09:30:00"
    }
  ]
}
```

没有保存进度的章节不会出现在 `items` 中。Frontend 可以把缺失记录视为 `not_started`。

### Update Lesson Progress

`PUT /api/progress/{course_id}/{lesson_id}`

Request：

```json
{
  "status": "in_progress"
}
```

Response：

```json
{
  "course_id": "python-basics",
  "lesson_id": "001-getting-started",
  "status": "in_progress",
  "updated_at": "2026-07-08 09:30:00"
}
```

未知课程或章节返回 `404`。非法 `status` 返回 FastAPI validation error，通常为 `422`。
