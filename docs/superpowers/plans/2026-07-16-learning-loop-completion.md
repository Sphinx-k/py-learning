# Learning Loop Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为课程详情增加可持久化的任务通过进度，在每课全部任务通过后自动完成章节，并提供明确的下一课衔接。

**Architecture:** Backend 以现有 `exercise_check_history` 为任务通过事实来源，提供章节任务状态读模型，并在成功判题后统一同步 `learning_progress`。Frontend 通过新增只读 API 展示任务进度，判题后刷新任务与章节状态，继续使用当前课程顺序计算下一课。

**Tech Stack:** Python 3.11+、FastAPI、Pydantic、SQLite、pytest、React 19、TypeScript、Vitest、Testing Library、CSS、Tauri 2 开发壳。

## Global Constraints

- Markdown 正文默认使用中文；API、schema、代码标识符保留英文。
- 不修改 `src-tauri/`、Tauri 配置或 package dependencies。
- 不重构三栏 workbench。
- 不改变现有 API contract 语义；只新增 `GET /api/exercises/lesson-status`。
- 课程保持自由浏览；不增加顺序锁定、练习解锁或游戏化机制。
- 复用 `exercise_check_history` 与 `learning_progress`，不新增数据库表或迁移。
- 任务历史上至少通过一次即保持已通过；后续失败不得回退任务或章节状态。
- `total_tasks == 0` 时 `all_tasks_passed` 必须为 `false`。
- Frontend 状态加载失败不得阻塞正文阅读、示例载入、练习载入、判题或手动完成。
- 当前工作区已有课程刷新与 Markdown 列表的未提交改动。执行本计划前先单独审阅并收尾这些改动；不得 revert，也不得把它们意外混入本计划的任务提交。

---

## File Structure

- Create `backend/app/schemas/lesson_exercise_status.py`：定义章节任务状态 response model。
- Create `backend/app/services/lesson_exercise_status.py`：读取课程任务清单与成功历史，组装状态读模型。
- Modify `backend/app/services/exercise_check_history_repository.py`：提供章节维度的已通过 task id 查询。
- Modify `backend/app/api/exercises.py`：暴露 lesson-status API，并在判题成功后同步章节进度。
- Create `backend/tests/test_lesson_exercise_status.py`：覆盖状态汇总、历史不回退、旧任务过滤、空任务与 404。
- Modify `backend/tests/test_exercise_check_progress_link.py`：覆盖部分通过、全部通过自动完成和已完成不降级。
- Modify `docs/contracts/api.md`：记录新增只读 contract 与完成语义。
- Modify `src/shared/api/types.ts`：定义 frontend lesson status 类型。
- Modify `src/shared/api/client.ts`：实现 lesson status client。
- Modify `src/shared/api/client.test.ts`：验证 URL 与 response typing。
- Modify `src/features/workbench/Workbench.tsx`：读取状态、展示进度、判题后刷新、显示完成反馈与下一课。
- Modify `src/features/workbench/Workbench.css`：增加克制的进度、状态标记与完成区域样式。
- Modify `src/app/App.test.tsx`：扩展 mock backend，覆盖集成交互。

### Execution prerequisite: 收尾当前工作区

- [ ] **Step 1: 确认现有改动仍只属于课程刷新与 Markdown 列表阶段**

Run:

```powershell
git status --short
git diff -- backend/tests/test_courses_api.py content/courses/python-basics src/app/App.test.tsx src/features/workbench/Workbench.tsx src/features/workbench/Workbench.css
```

Expected: 只看到已知的 11 课内容刷新、第一课 exact assertions 与顶层无序列表渲染；不得看到 learning-loop API 或状态 UI 的半成品。

- [ ] **Step 2: 重新验证现有阶段**

Run:

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
cd backend
python -m pytest -v
```

Expected: frontend 48 tests 与 backend 51 tests 通过；backend 允许现有 Starlette deprecation warning。

- [ ] **Step 3: 将现有阶段作为独立提交收尾**

只暂存已审阅的课程刷新、Markdown 列表、对应 spec/plan 与测试文件；排除 `py_books/` 和其它个人资料：

```powershell
git add backend/tests/test_courses_api.py content/courses/python-basics src/app/App.test.tsx src/features/workbench/Workbench.tsx src/features/workbench/Workbench.css docs/superpowers/plans/2026-07-09-python-basics-course-refresh.md docs/superpowers/plans/2026-07-11-lesson-markdown-lists.md docs/superpowers/specs/2026-07-09-python-basics-course-refresh-design.md docs/superpowers/specs/2026-07-11-lesson-markdown-lists-design.md
git commit -m "feat: refresh Python course content and lesson lists"
```

Expected: learning-loop 实现开始前，重叠文件 `Workbench.tsx`、`Workbench.css`、`App.test.tsx` 不再带有未提交的上一阶段改动。

---

### Task 1: Backend Lesson Exercise Status Read Model

**Files:**
- Create: `backend/app/schemas/lesson_exercise_status.py`
- Create: `backend/app/services/lesson_exercise_status.py`
- Modify: `backend/app/services/exercise_check_history_repository.py`
- Modify: `backend/app/api/exercises.py`
- Create: `backend/tests/test_lesson_exercise_status.py`

**Interfaces:**
- Consumes: `get_lesson_detail(course_id: str, lesson_id: str) -> LessonDetailResponse` and SQLite `exercise_check_history` rows.
- Produces: `get_lesson_exercise_status(db_path: Path, course_id: str, lesson_id: str) -> LessonExerciseStatusResponse` and `GET /api/exercises/lesson-status`.

- [ ] **Step 1: Write failing endpoint and aggregation tests**

Create `backend/tests/test_lesson_exercise_status.py`:

```python
import sqlite3

import pytest
from fastapi.testclient import TestClient

from app.api import exercises as exercises_api
from app.main import app
from app.schemas.course import LessonDetailResponse
from app.services import lesson_exercise_status as lesson_status_service
from app.services.database import initialize_database


@pytest.fixture
def client_and_db(tmp_path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(exercises_api, "DEFAULT_DB_PATH", db_path)
    return TestClient(app), db_path


def test_lesson_status_tracks_passed_tasks_without_regression(client_and_db):
    client, _ = client_and_db

    initial = client.get(
        "/api/exercises/lesson-status",
        params={"course_id": "python-basics", "lesson_id": "001-getting-started"},
    )
    assert initial.status_code == 200
    assert initial.json() == {
        "course_id": "python-basics",
        "lesson_id": "001-getting-started",
        "passed_tasks": 0,
        "total_tasks": 2,
        "all_tasks_passed": False,
        "tasks": [
            {"task_id": "change-greeting", "passed": False},
            {"task_id": "run-note", "passed": False},
        ],
    }

    client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n',
        },
    )
    client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return "Hello"\n',
        },
    )

    status = client.get(
        "/api/exercises/lesson-status",
        params={"course_id": "python-basics", "lesson_id": "001-getting-started"},
    )
    assert status.json()["passed_tasks"] == 1
    assert status.json()["tasks"][0] == {"task_id": "change-greeting", "passed": True}


def test_lesson_status_ignores_removed_task_history(client_and_db):
    client, db_path = client_and_db
    with sqlite3.connect(db_path) as connection:
        connection.execute(
            """
            insert into exercise_check_history (
                course_id, lesson_id, task_id, passed, summary, source, results_json, checked_at
            ) values (?, ?, ?, 1, ?, ?, '[]', current_timestamp)
            """,
            ("python-basics", "001-getting-started", "removed-task", "passed", "pass"),
        )

    response = client.get(
        "/api/exercises/lesson-status",
        params={"course_id": "python-basics", "lesson_id": "001-getting-started"},
    )
    assert response.status_code == 200
    assert response.json()["passed_tasks"] == 0
    assert [task["task_id"] for task in response.json()["tasks"]] == [
        "change-greeting",
        "run-note",
    ]


def test_empty_lesson_is_not_automatically_passed(tmp_path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(
        lesson_status_service,
        "get_lesson_detail",
        lambda course_id, lesson_id: LessonDetailResponse(
            course_id=course_id,
            id=lesson_id,
            title="Empty",
            body_markdown="",
            examples=[],
            tasks=[],
        ),
    )

    result = lesson_status_service.get_lesson_exercise_status(
        db_path, "python-basics", "empty-lesson"
    )
    assert result.total_tasks == 0
    assert result.passed_tasks == 0
    assert result.all_tasks_passed is False


def test_lesson_status_returns_404_for_unknown_lesson(client_and_db):
    client, _ = client_and_db
    response = client.get(
        "/api/exercises/lesson-status",
        params={"course_id": "python-basics", "lesson_id": "missing"},
    )
    assert response.status_code == 404
    assert response.json()["detail"] == "Lesson not found"
```

- [ ] **Step 2: Run the focused tests and verify the red state**

Run:

```powershell
cd backend
python -m pytest tests/test_lesson_exercise_status.py -v
```

Expected: collection fails because `app.services.lesson_exercise_status` does not exist, or endpoint assertions fail with `404` before the route is implemented.

- [ ] **Step 3: Add response schemas**

Create `backend/app/schemas/lesson_exercise_status.py`:

```python
from pydantic import BaseModel, Field


class LessonExerciseTaskStatus(BaseModel):
    task_id: str
    passed: bool


class LessonExerciseStatusResponse(BaseModel):
    course_id: str
    lesson_id: str
    passed_tasks: int
    total_tasks: int
    all_tasks_passed: bool
    tasks: list[LessonExerciseTaskStatus] = Field(default_factory=list)
```

- [ ] **Step 4: Add the passed-task repository query**

Append to `backend/app/services/exercise_check_history_repository.py`:

```python
def list_passed_exercise_task_ids(
    db_path: Path,
    course_id: str,
    lesson_id: str,
) -> set[str]:
    with sqlite3.connect(db_path) as connection:
        rows = connection.execute(
            """
            select distinct task_id
            from exercise_check_history
            where course_id = ? and lesson_id = ? and passed = 1
            """,
            (course_id, lesson_id),
        ).fetchall()

    return {str(row[0]) for row in rows}
```

- [ ] **Step 5: Implement the focused lesson status service**

Create `backend/app/services/lesson_exercise_status.py`:

```python
from pathlib import Path

from app.schemas.lesson_exercise_status import (
    LessonExerciseStatusResponse,
    LessonExerciseTaskStatus,
)
from app.services.content_repository import get_lesson_detail
from app.services.exercise_check_history_repository import list_passed_exercise_task_ids


def get_lesson_exercise_status(
    db_path: Path,
    course_id: str,
    lesson_id: str,
) -> LessonExerciseStatusResponse:
    detail = get_lesson_detail(course_id, lesson_id)
    task_ids = [task.id for task in detail.tasks]
    current_task_ids = set(task_ids)
    passed_task_ids = list_passed_exercise_task_ids(db_path, course_id, lesson_id)
    passed_current_task_ids = current_task_ids & passed_task_ids
    total_tasks = len(task_ids)
    passed_tasks = len(passed_current_task_ids)

    return LessonExerciseStatusResponse(
        course_id=course_id,
        lesson_id=lesson_id,
        passed_tasks=passed_tasks,
        total_tasks=total_tasks,
        all_tasks_passed=total_tasks > 0 and passed_tasks == total_tasks,
        tasks=[
            LessonExerciseTaskStatus(task_id=task_id, passed=task_id in passed_current_task_ids)
            for task_id in task_ids
        ],
    )
```

- [ ] **Step 6: Expose the read-only endpoint**

Add imports and the following route to `backend/app/api/exercises.py`:

```python
from app.schemas.lesson_exercise_status import LessonExerciseStatusResponse
from app.services.lesson_exercise_status import get_lesson_exercise_status


@router.get("/lesson-status", response_model=LessonExerciseStatusResponse)
def lesson_exercise_status(
    course_id: str = Query(...),
    lesson_id: str = Query(...),
) -> LessonExerciseStatusResponse:
    try:
        initialize_database(DEFAULT_DB_PATH)
        return get_lesson_exercise_status(DEFAULT_DB_PATH, course_id, lesson_id)
    except ContentNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
```

- [ ] **Step 7: Run focused and backend regression tests**

Run:

```powershell
cd backend
python -m pytest tests/test_lesson_exercise_status.py tests/test_exercise_check_history.py -v
```

Expected: all selected tests pass; no database file is written outside each test's temporary directory for the new status tests.

- [ ] **Step 8: Commit the backend read model**

```powershell
git add backend/app/schemas/lesson_exercise_status.py backend/app/services/lesson_exercise_status.py backend/app/services/exercise_check_history_repository.py backend/app/api/exercises.py backend/tests/test_lesson_exercise_status.py
git commit -m "feat: expose lesson exercise status"
```

---

### Task 2: Automatic Lesson Completion After Exercise Checks

**Files:**
- Modify: `backend/app/api/exercises.py`
- Modify: `backend/tests/test_exercise_check_progress_link.py`

**Interfaces:**
- Consumes: `get_lesson_exercise_status(...) -> LessonExerciseStatusResponse` from Task 1.
- Produces: successful checks set `in_progress` until all current tasks pass, then set `completed`; existing completed progress never regresses.

- [ ] **Step 1: Isolate the progress-link tests and express the full completion rule**

Refactor the test setup in `backend/tests/test_exercise_check_progress_link.py` to patch `DEFAULT_DB_PATH` to `tmp_path`, then replace the first test with:

```python
import pytest
from fastapi.testclient import TestClient

from app.api import exercises as exercises_api
from app.main import app
from app.services.database import initialize_database
from app.services.progress_repository import list_progress, set_lesson_progress


@pytest.fixture
def client_and_db(tmp_path, monkeypatch):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    monkeypatch.setattr(exercises_api, "DEFAULT_DB_PATH", db_path)
    return TestClient(app), db_path


def _status(db_path):
    item = next(
        (
            progress
            for progress in list_progress(db_path)
            if progress.course_id == "python-basics"
            and progress.lesson_id == "001-getting-started"
        ),
        None,
    )
    return None if item is None else item.status


def test_exercise_checks_complete_lesson_only_after_every_task_passes(client_and_db):
    client, db_path = client_and_db

    first = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n',
        },
    )
    assert first.status_code == 200
    assert first.json()["passed"] is True
    assert _status(db_path) == "in_progress"

    second = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "run-note",
            "source": 'def run_note(filename):\n    return f"{filename} ready"\n',
        },
    )
    assert second.status_code == 200
    assert second.json()["passed"] is True
    assert _status(db_path) == "completed"


def test_failed_check_does_not_start_or_downgrade_lesson(client_and_db):
    client, db_path = client_and_db
    set_lesson_progress(
        db_path, "python-basics", "001-getting-started", "completed"
    )

    response = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return "Hello"\n',
        },
    )
    assert response.status_code == 200
    assert response.json()["passed"] is False
    assert _status(db_path) == "completed"


def test_failed_check_on_fresh_lesson_does_not_create_progress(client_and_db):
    client, db_path = client_and_db

    response = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return "Hello"\n',
        },
    )
    assert response.status_code == 200
    assert response.json()["passed"] is False
    assert _status(db_path) is None
```

- [ ] **Step 2: Run the focused test and verify the red state**

Run:

```powershell
cd backend
python -m pytest tests/test_exercise_check_progress_link.py -v
```

Expected: the second successful task leaves status `in_progress`, proving the current `_bump_progress_if_not_started` behavior is incomplete.

- [ ] **Step 3: Replace the one-way bump with status reconciliation**

In `backend/app/api/exercises.py`, remove `contextlib.suppress`, keep database persistence inside the request path, and replace `_bump_progress_if_not_started` with:

```python
def _sync_progress_after_passed_check(
    db_path: Path,
    course_id: str,
    lesson_id: str,
) -> None:
    lesson_status = get_lesson_exercise_status(db_path, course_id, lesson_id)
    existing = {
        (item.course_id, item.lesson_id): item.status
        for item in list_progress(db_path)
    }
    current_status = existing.get((course_id, lesson_id))

    if lesson_status.all_tasks_passed:
        set_lesson_progress(db_path, course_id, lesson_id, "completed")
    elif current_status is None or current_status == "not_started":
        set_lesson_progress(db_path, course_id, lesson_id, "in_progress")
```

Update the persistence section of `exercise_check` to:

```python
    initialize_database(DEFAULT_DB_PATH)
    record_exercise_check(
        DEFAULT_DB_PATH,
        request.course_id,
        request.lesson_id,
        request.task_id,
        request.source,
        result,
    )
    if result.passed:
        _sync_progress_after_passed_check(
            DEFAULT_DB_PATH,
            request.course_id,
            request.lesson_id,
        )

    return result
```

This preserves the existing check response body. A storage or synchronization failure now produces an HTTP error instead of silently returning a check result whose history was not saved.

- [ ] **Step 4: Run backend focused and full tests**

Run:

```powershell
cd backend
python -m pytest tests/test_exercise_check_progress_link.py tests/test_lesson_exercise_status.py tests/test_exercise_check_api.py -v
python -m pytest -v
```

Expected: all focused tests and all backend tests pass; only the existing Starlette deprecation warning remains.

- [ ] **Step 5: Commit automatic completion**

```powershell
git add backend/app/api/exercises.py backend/tests/test_exercise_check_progress_link.py
git commit -m "feat: complete lessons after all exercises pass"
```

---

### Task 3: Contract And Frontend API Client

**Files:**
- Modify: `docs/contracts/api.md`
- Modify: `src/shared/api/types.ts`
- Modify: `src/shared/api/client.ts`
- Modify: `src/shared/api/client.test.ts`

**Interfaces:**
- Consumes: `GET /api/exercises/lesson-status` from Task 1.
- Produces: `fetchLessonExerciseStatus(courseId: string, lessonId: string) -> Promise<LessonExerciseStatusResponse>`.

- [ ] **Step 1: Write the failing API client test**

Add `fetchLessonExerciseStatus` to the imports in `src/shared/api/client.test.ts`, then add:

```typescript
it("fetches aggregated exercise status for a lesson", async () => {
  const fetchSpy = vi.spyOn(globalThis, "fetch").mockReturnValue(
    jsonResponse({
      course_id: "python-basics",
      lesson_id: "001-getting-started",
      passed_tasks: 1,
      total_tasks: 2,
      all_tasks_passed: false,
      tasks: [
        { task_id: "change-greeting", passed: true },
        { task_id: "run-note", passed: false },
      ],
    }),
  );

  const result = await fetchLessonExerciseStatus(
    "python-basics",
    "001-getting-started",
  );

  expect(fetchSpy).toHaveBeenCalledWith(
    "http://127.0.0.1:8765/api/exercises/lesson-status?course_id=python-basics&lesson_id=001-getting-started",
  );
  expect(result.passed_tasks).toBe(1);
  expect(result.tasks[0]).toEqual({ task_id: "change-greeting", passed: true });
});
```

- [ ] **Step 2: Run the client test and verify the red state**

Run:

```powershell
npm.cmd run test:frontend -- --run src/shared/api/client.test.ts
```

Expected: FAIL because `fetchLessonExerciseStatus` is not exported.

- [ ] **Step 3: Add exact frontend types**

Append to `src/shared/api/types.ts`:

```typescript
export interface LessonExerciseTaskStatus {
  task_id: string;
  passed: boolean;
}

export interface LessonExerciseStatusResponse {
  course_id: string;
  lesson_id: string;
  passed_tasks: number;
  total_tasks: number;
  all_tasks_passed: boolean;
  tasks: LessonExerciseTaskStatus[];
}
```

- [ ] **Step 4: Implement the client method**

Import `LessonExerciseStatusResponse` in `src/shared/api/client.ts` and add:

```typescript
export async function fetchLessonExerciseStatus(
  courseId: string,
  lessonId: string,
): Promise<LessonExerciseStatusResponse> {
  const params = new URLSearchParams({
    course_id: courseId,
    lesson_id: lessonId,
  });
  const response = await fetch(
    `${API_BASE_URL}/api/exercises/lesson-status?${params.toString()}`,
  );

  if (!response.ok) {
    throw new Error(`练习进度请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<LessonExerciseStatusResponse>;
}
```

- [ ] **Step 5: Document the new contract**

Add this section after `Exercise Check History` in `docs/contracts/api.md`:

````markdown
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
````

- [ ] **Step 6: Verify client and typecheck**

Run:

```powershell
npm.cmd run test:frontend -- --run src/shared/api/client.test.ts
npm.cmd run typecheck
```

Expected: client tests and TypeScript typecheck pass.

- [ ] **Step 7: Commit the contract and client**

```powershell
git add docs/contracts/api.md src/shared/api/types.ts src/shared/api/client.ts src/shared/api/client.test.ts
git commit -m "feat: add lesson exercise status client"
```

---

### Task 4: Lesson Exercise Progress UI

**Files:**
- Modify: `src/app/App.test.tsx`
- Modify: `src/features/workbench/Workbench.tsx`
- Modify: `src/features/workbench/Workbench.css`

**Interfaces:**
- Consumes: `fetchLessonExerciseStatus()` and `LessonExerciseStatusResponse` from Task 3.
- Produces: current lesson progress summary, per-task status badges, loading/error states, and status refresh after every exercise check.

- [ ] **Step 1: Extend the mock backend with lesson status state**

Add to `MockBackendOptions` in `src/app/App.test.tsx`:

```typescript
lessonExerciseStatus?: {
  course_id: string;
  lesson_id: string;
  passed_tasks: number;
  total_tasks: number;
  all_tasks_passed: boolean;
  tasks: Array<{ task_id: string; passed: boolean }>;
};
lessonExerciseStatusError?: boolean;
```

Inside `mockBackend`, initialize mutable status and add the GET route before the POST check route:

```typescript
let lessonExerciseStatus = options.lessonExerciseStatus ?? {
  course_id: "bioinformatics-basics",
  lesson_id: "001-fasta-intro",
  passed_tasks: 0,
  total_tasks: 1,
  all_tasks_passed: false,
  tasks: [{ task_id: "count-motif", passed: false }],
};

if (url.includes("/api/exercises/lesson-status")) {
  if (options.lessonExerciseStatusError) {
    return jsonResponse({ detail: "Unavailable" }, 503);
  }
  return jsonResponse(lessonExerciseStatus);
}
```

When the mocked `POST /api/exercises/check` returns `passed: true`, update the matching task and recompute counts before returning the check response:

```typescript
const checkResponse = options.exerciseCheckResponse ?? {
  passed: true,
  summary: "练习检查通过。",
  results: [],
};
if (checkResponse.passed) {
  lessonExerciseStatus = {
    ...lessonExerciseStatus,
    passed_tasks: lessonExerciseStatus.total_tasks,
    all_tasks_passed: lessonExerciseStatus.total_tasks > 0,
    tasks: lessonExerciseStatus.tasks.map((task) => ({ ...task, passed: true })),
  };
}
return jsonResponse(checkResponse);
```

- [ ] **Step 2: Write failing progress, refresh, and error tests**

Add these integration tests to `src/app/App.test.tsx`:

```typescript
it("shows lesson exercise progress and per-task status", async () => {
  const user = userEvent.setup();
  mockBackend();
  render(<App />);

  await user.click(screen.getByRole("button", { name: "打开课程导航" }));
  await user.click(screen.getByRole("tab", { name: "生物信息学" }));
  await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));

  const detail = await screen.findByRole("region", { name: "章节教程详情" });
  expect(within(detail).getByLabelText("练习进度")).toHaveTextContent("0 / 1");
  expect(within(detail).getByText("未通过")).toBeInTheDocument();
});

it("refreshes lesson exercise progress after a successful check", async () => {
  const user = userEvent.setup();
  const fetchSpy = mockBackend();
  render(<App />);

  await user.click(screen.getByRole("button", { name: "打开课程导航" }));
  await user.click(screen.getByRole("tab", { name: "生物信息学" }));
  await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
  await user.click(await screen.findByRole("button", { name: "载入练习" }));
  await user.click(screen.getByRole("button", { name: "检查练习" }));

  expect(await screen.findByText("已通过")).toBeInTheDocument();
  expect(screen.getByLabelText("练习进度")).toHaveTextContent("1 / 1");
  expect(
    fetchSpy.mock.calls.filter(([url]) => url.toString().includes("/lesson-status")),
  ).toHaveLength(2);
});

it("keeps lesson content usable when exercise status fails", async () => {
  const user = userEvent.setup();
  mockBackend({ lessonExerciseStatusError: true });
  render(<App />);

  await user.click(screen.getByRole("button", { name: "打开课程导航" }));
  await user.click(screen.getByRole("tab", { name: "生物信息学" }));
  await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));

  expect(await screen.findByText("练习进度暂时无法读取。")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "载入示例" })).toBeEnabled();
  expect(screen.getByRole("button", { name: "载入练习" })).toBeEnabled();
  expect(await screen.findByRole("button", { name: "标记完成" })).toBeEnabled();
});
```

- [ ] **Step 3: Run the focused App tests and verify the red state**

Run:

```powershell
npm.cmd run test:frontend -- --run src/app/App.test.tsx
```

Expected: new assertions fail because the course detail does not load or render lesson exercise status.

- [ ] **Step 4: Add keyed status state and loader to Workbench**

Import `fetchLessonExerciseStatus` and `LessonExerciseStatusResponse`. Add state keyed by the existing `lessonDetailKey`:

```typescript
const [lessonExerciseStatuses, setLessonExerciseStatuses] = useState<
  Record<string, LessonExerciseStatusResponse>
>({});
const [loadingLessonExerciseKey, setLoadingLessonExerciseKey] = useState<string | null>(null);
const [lessonExerciseErrors, setLessonExerciseErrors] = useState<Record<string, string>>({});

const loadLessonExerciseStatus = useCallback(async (courseId: string, lessonId: string) => {
  const key = lessonDetailKey(courseId, lessonId);
  setLoadingLessonExerciseKey(key);
  setLessonExerciseErrors((current) => {
    const next = { ...current };
    delete next[key];
    return next;
  });

  try {
    const response = await fetchLessonExerciseStatus(courseId, lessonId);
    setLessonExerciseStatuses((current) => ({ ...current, [key]: response }));
    return response;
  } catch (error) {
    setLessonExerciseErrors((current) => ({
      ...current,
      [key]: error instanceof Error ? error.message : "练习进度暂时无法读取。",
    }));
    return null;
  } finally {
    setLoadingLessonExerciseKey((current) => (current === key ? null : current));
  }
}, []);
```

Call `void loadLessonExerciseStatus(activeTrack.id, lessonId)` near the start of `openLessonDetail`, before the cached lesson-detail early return. In `checkCurrentExercise`, after the check result resolves, run:

```typescript
await Promise.all([
  loadExerciseCheckHistory(),
  loadLessonExerciseStatus(activeTaskContext.courseId, activeTaskContext.lessonId),
]);
```

- [ ] **Step 5: Render summary and per-task state**

Derive the current status and a helper map:

```typescript
const selectedLessonExerciseKey = drawerLesson
  ? lessonDetailKey(activeTrack.id, drawerLesson.id)
  : null;
const selectedLessonExerciseStatus = selectedLessonExerciseKey
  ? lessonExerciseStatuses[selectedLessonExerciseKey] ?? null
  : null;
const selectedTaskStatus = new Map(
  selectedLessonExerciseStatus?.tasks.map((task) => [task.task_id, task.passed]) ?? [],
);
```

Below the existing `lesson-progress-actions`, render:

```tsx
{selectedLessonExerciseKey && loadingLessonExerciseKey === selectedLessonExerciseKey ? (
  <p className="lesson-exercise-loading">正在读取练习进度。</p>
) : selectedLessonExerciseKey && lessonExerciseErrors[selectedLessonExerciseKey] ? (
  <p className="progress-error">练习进度暂时无法读取。</p>
) : selectedLessonExerciseStatus ? (
  <div className="lesson-exercise-progress" aria-label="练习进度">
    <span>练习进度</span>
    <strong>
      {selectedLessonExerciseStatus.passed_tasks} / {selectedLessonExerciseStatus.total_tasks}
    </strong>
    <span className="lesson-exercise-progress-track" aria-hidden="true">
      <span
        style={{
          width: `${
            selectedLessonExerciseStatus.total_tasks === 0
              ? 0
              : (selectedLessonExerciseStatus.passed_tasks /
                  selectedLessonExerciseStatus.total_tasks) *
                100
          }%`,
        }}
      />
    </span>
  </div>
) : null}
```

Inside each task `.lesson-card-heading`, group the title and status:

```tsx
<div className="lesson-task-heading">
  <strong>{task.title}</strong>
  <span
    className={`lesson-task-status${selectedTaskStatus.get(task.id) ? " passed" : ""}`}
  >
    {selectedTaskStatus.get(task.id) ? "已通过" : "未通过"}
  </span>
</div>
```

- [ ] **Step 6: Add warm, restrained styles**

Add to `src/features/workbench/Workbench.css`:

```css
.lesson-exercise-loading {
  margin: -4px 0 2px;
  color: var(--color-muted);
  font-size: 12px;
}

.lesson-exercise-progress {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 6px 10px;
  color: var(--color-muted);
  font-size: 12px;
}

.lesson-exercise-progress strong {
  color: var(--color-charcoal);
  font-variant-numeric: tabular-nums;
}

.lesson-exercise-progress-track {
  grid-column: 1 / -1;
  height: 3px;
  overflow: hidden;
  background: var(--color-border-soft);
  border-radius: var(--radius-sm);
}

.lesson-exercise-progress-track > span {
  display: block;
  height: 100%;
  background: var(--color-coral);
  transition: width 160ms ease;
}

.lesson-task-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.lesson-task-status {
  padding: 2px 6px;
  color: var(--color-muted);
  background: var(--color-paper-inset);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  font-size: 11px;
  font-weight: 650;
}

.lesson-task-status.passed {
  color: var(--color-coral-strong);
  border-color: color-mix(in srgb, var(--color-coral) 42%, var(--color-border-soft));
}
```

- [ ] **Step 7: Verify focused frontend behavior**

Run:

```powershell
npm.cmd run test:frontend -- --run src/app/App.test.tsx
npm.cmd run typecheck
```

Expected: App tests and typecheck pass; no existing course, editor, run, lens, or check interaction regresses.

- [ ] **Step 8: Commit the progress UI**

```powershell
git add src/app/App.test.tsx src/features/workbench/Workbench.tsx src/features/workbench/Workbench.css
git commit -m "feat: show lesson exercise progress"
```

---

### Task 5: Completion Feedback And Next-Lesson Handoff

**Files:**
- Modify: `src/app/App.test.tsx`
- Modify: `src/features/workbench/Workbench.tsx`
- Modify: `src/features/workbench/Workbench.css`

**Interfaces:**
- Consumes: lesson exercise status from Task 4 and existing `LearningProgressItem` state.
- Produces: post-check progress refresh, “本课完成”, “进入下一课 →”, and final path completion feedback.

- [ ] **Step 1: Give the test catalog a real next lesson**

Add a second lesson to the Python Basics section in `courseCatalogResponse`:

```typescript
{
  id: "002-variables",
  title: "变量、字符串和数字",
  meta: "基础 · 15 分钟",
  status: "准备中",
  summary: "用清楚的名称保存文本和数字。",
},
```

Add these exact detail fixtures:

```typescript
const pythonLessonDetailResponses = {
  "001-getting-started": {
    course_id: "python-basics",
    id: "001-getting-started",
    title: "第一段 Python 代码",
    body_markdown: "# 第一段 Python 代码\n\n先运行，再观察。",
    examples: [],
    tasks: [
      {
        id: "change-greeting",
        title: "保留样本名",
        prompt: "返回包含样本名的问候语。",
        starter_code: "def hello_sample(sample_name):\n    return sample_name\n",
        checks: [],
      },
      {
        id: "run-note",
        title: "生成运行记录",
        prompt: "返回包含文件名和 ready 的记录。",
        starter_code: "def run_note(filename):\n    return filename\n",
        checks: [],
      },
    ],
  },
  "002-variables": {
    course_id: "python-basics",
    id: "002-variables",
    title: "变量、字符串和数字",
    body_markdown: "# 变量、字符串和数字\n\n用名字保存值。",
    examples: [],
    tasks: [],
  },
};
```

Add these exact mock routes after the course catalog route and before the generic fallback:

```typescript
if (url.endsWith("/api/courses/python-basics/lessons/001-getting-started")) {
  return jsonResponse(pythonLessonDetailResponses["001-getting-started"]);
}

if (url.endsWith("/api/courses/python-basics/lessons/002-variables")) {
  return jsonResponse(pythonLessonDetailResponses["002-variables"]);
}
```

- [ ] **Step 2: Make the mock reproduce backend automatic completion**

When the mocked successful check makes `lessonExerciseStatus.all_tasks_passed` true, update `progressItems`:

```typescript
progressItems = progressItems.filter(
  (item) =>
    item.course_id !== lessonExerciseStatus.course_id ||
    item.lesson_id !== lessonExerciseStatus.lesson_id,
);
progressItems.push({
  course_id: lessonExerciseStatus.course_id,
  lesson_id: lessonExerciseStatus.lesson_id,
  status: "completed",
  updated_at: "2026-07-16 10:00:00",
});
```

- [ ] **Step 3: Write failing completion and navigation tests**

Add:

```typescript
it("stays on a completed lesson and offers the next lesson", async () => {
  const user = userEvent.setup();
  mockBackend({
    progressItems: [
      {
        course_id: "python-basics",
        lesson_id: "001-getting-started",
        status: "completed",
        updated_at: "2026-07-16 10:00:00",
      },
    ],
    lessonExerciseStatus: {
      course_id: "python-basics",
      lesson_id: "001-getting-started",
      passed_tasks: 0,
      total_tasks: 2,
      all_tasks_passed: false,
      tasks: [
        { task_id: "change-greeting", passed: false },
        { task_id: "run-note", passed: false },
      ],
    },
  });
  render(<App />);

  await user.click(screen.getByRole("button", { name: "打开课程导航" }));
  await user.click(await screen.findByRole("button", { name: /第一段 Python 代码/i }));

  const completion = await screen.findByRole("region", { name: "章节完成" });
  expect(completion).toHaveTextContent("本课完成");
  expect(completion).toHaveTextContent("练习 0 / 2");

  await user.click(within(completion).getByRole("button", { name: "进入下一课" }));
  expect(
    await screen.findByRole("heading", { level: 2, name: "变量、字符串和数字" }),
  ).toBeInTheDocument();
});

it("shows path completion instead of a next button on the final lesson", async () => {
  const user = userEvent.setup();
  mockBackend({
    progressItems: [
      {
        course_id: "python-basics",
        lesson_id: "002-variables",
        status: "completed",
        updated_at: "2026-07-16 10:00:00",
      },
    ],
    lessonExerciseStatus: {
      course_id: "python-basics",
      lesson_id: "002-variables",
      passed_tasks: 0,
      total_tasks: 0,
      all_tasks_passed: false,
      tasks: [],
    },
  });
  render(<App />);

  await user.click(screen.getByRole("button", { name: "打开课程导航" }));
  await user.click(screen.getByRole("button", { name: /变量、字符串和数字/i }));

  const completion = await screen.findByRole("region", { name: "章节完成" });
  expect(completion).toHaveTextContent("Python 基础路径已完成");
  expect(within(completion).queryByRole("button", { name: "进入下一课" })).not.toBeInTheDocument();
});

it("shows completion after the final exercise passes without closing the lesson", async () => {
  const user = userEvent.setup();
  mockBackend({
    progressItems: [
      {
        course_id: "bioinformatics-basics",
        lesson_id: "001-fasta-intro",
        status: "in_progress",
        updated_at: "2026-07-16 09:00:00",
      },
    ],
  });
  render(<App />);

  await user.click(screen.getByRole("button", { name: "打开课程导航" }));
  await user.click(screen.getByRole("tab", { name: "生物信息学" }));
  await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
  await user.click(await screen.findByRole("button", { name: "载入练习" }));
  await user.click(screen.getByRole("button", { name: "检查练习" }));

  const completion = await screen.findByRole("region", { name: "章节完成" });
  expect(completion).toHaveTextContent("本课完成");
  expect(completion).toHaveTextContent("练习 1 / 1");
});
```

- [ ] **Step 4: Run the App tests and verify the red state**

Run:

```powershell
npm.cmd run test:frontend -- --run src/app/App.test.tsx
```

Expected: FAIL because no completion region or next-lesson action exists.

- [ ] **Step 5: Refactor learning progress loading into a reusable callback**

Extract the current initial `fetchLearningProgress` effect body into:

```typescript
const loadLearningProgress = useCallback(async () => {
  try {
    const response = await fetchLearningProgress();
    setLearningProgress(
      Object.fromEntries(
        response.items.map((item) => [progressKey(item.course_id, item.lesson_id), item]),
      ),
    );
    setProgressLoaded(true);
    setProgressError(null);
  } catch (error) {
    setProgressLoaded(false);
    setProgressError(error instanceof Error ? error.message : "学习进度请求失败。");
  }
}, []);

useEffect(() => {
  void loadLearningProgress();
}, [loadLearningProgress]);
```

After a resolved exercise check, include `loadLearningProgress()` in the existing `Promise.all` so the backend automatic completion becomes visible without closing the drawer.

- [ ] **Step 6: Derive completion and next lesson without locking navigation**

Near the existing active lesson calculations, add:

```typescript
const drawerLessonIndex = drawerLesson
  ? activeTrack.lessons.findIndex((lesson) => lesson.id === drawerLesson.id)
  : -1;
const nextDrawerLesson =
  drawerLessonIndex >= 0 ? activeTrack.lessons[drawerLessonIndex + 1] ?? null : null;
const drawerLessonProgress = drawerLesson
  ? getLessonProgressStatus(activeTrack.id, drawerLesson.id)
  : null;
const isDrawerLessonCompleted = drawerLessonProgress === "completed";
```

Do not modify the course list buttons or introduce `disabled` state.

- [ ] **Step 7: Render completion feedback after the task list**

```tsx
{isDrawerLessonCompleted ? (
  <section className="lesson-completion" aria-label="章节完成">
    <div>
      <strong>本课完成</strong>
      {selectedLessonExerciseStatus ? (
        <span>
          练习 {selectedLessonExerciseStatus.passed_tasks} /{
            selectedLessonExerciseStatus.total_tasks
          }
        </span>
      ) : null}
    </div>
    {nextDrawerLesson ? (
      <button
        className="lesson-next-button"
        type="button"
        onClick={() => void openLessonDetail(nextDrawerLesson.id)}
      >
        进入下一课 <span aria-hidden="true">→</span>
      </button>
    ) : (
      <span className="lesson-path-complete">{activeTrack.title}已完成</span>
    )}
  </section>
) : null}
```

- [ ] **Step 8: Style the completion handoff**

Add:

```css
.lesson-completion {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  background: color-mix(in srgb, var(--color-coral) 7%, var(--color-paper-raised));
  border: 1px solid color-mix(in srgb, var(--color-coral) 28%, var(--color-border-soft));
  border-radius: var(--radius-md);
}

.lesson-completion > div {
  display: grid;
  gap: 2px;
}

.lesson-completion strong {
  color: var(--color-charcoal);
  font-size: 13px;
}

.lesson-completion span {
  color: var(--color-muted);
  font-size: 12px;
}

.lesson-next-button {
  min-height: 30px;
  padding: 6px 9px;
  color: var(--color-charcoal);
  background: var(--color-coral);
  border: 1px solid var(--color-coral);
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 650;
  cursor: pointer;
}

.lesson-path-complete {
  text-align: right;
  font-weight: 650;
}
```

- [ ] **Step 9: Run frontend integration tests**

Run:

```powershell
npm.cmd run test:frontend -- --run src/app/App.test.tsx
npm.cmd run typecheck
```

Expected: completion, next lesson, final path, existing manual progress, course navigation, editor and exercise tests all pass.

- [ ] **Step 10: Commit completion handoff**

```powershell
git add src/app/App.test.tsx src/features/workbench/Workbench.tsx src/features/workbench/Workbench.css
git commit -m "feat: guide learners to the next lesson"
```

---

### Task 6: Visible Product Review And Full Verification

**Files:**
- Modify only if visual review exposes a scoped defect in Task 4 or Task 5 files.

**Interfaces:**
- Consumes: complete backend/frontend learning loop.
- Produces: verified visible behavior, full test evidence, and a clean stage handoff.

- [ ] **Step 1: Start or reuse visible development preview**

Run the existing services and open `http://127.0.0.1:5173/` in the Codex in-app browser. Keep the preview visible to the project owner while reviewing. Do not run a production `.exe` build for this frontend/backend stage.

- [ ] **Step 2: Review the real first lesson**

In the visible UI:

1. Open “课程” → “Python 基础” → “起步与运行代码”。
2. Confirm the progress line displays `0 / 2`, `1 / 2`, or `2 / 2` from persisted local history.
3. Confirm each task badge matches its persisted status.
4. Load and pass the remaining first-lesson tasks.
5. Confirm the page stays on the lesson, shows “本课完成”, and displays “进入下一课”。
6. Click “进入下一课” and confirm “变量、字符串和数字” opens without locking any other course item.
7. Check the course drawer at its normal width for clipped labels, excessive nested-card appearance, or cold/high-saturation colors.

- [ ] **Step 3: Run required verification commands**

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
cd backend
python -m pytest -v
```

Expected: all commands exit `0`. Record exact frontend/backend test counts and any warnings in the final handoff.

- [ ] **Step 4: Inspect boundaries and diff hygiene**

Run:

```powershell
git status --short
git diff --check
git diff --stat
```

Expected: no changes under `src-tauri/`, no package dependency changes, no API semantic rewrites, no whitespace errors, and no unrelated personal files staged.

- [ ] **Step 5: Commit any scoped visual correction**

If Step 2 required a small CSS or accessible-copy correction, stage only the affected Task 4/5 files and commit:

```powershell
git commit -m "fix: polish lesson completion feedback"
```

If no correction was needed, do not create an empty commit.
