# Exercise Check MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a contract-backed exercise check MVP and refine the collapsed run-history UI so it no longer reserves console width.

**Architecture:** Backend adds a focused exercise-check API that reads task checks from `content/` and reuses the existing isolated Python runner. Frontend adds typed API support and a small workbench feedback module shown only for loaded tasks. The run-history collapsed state becomes a compact floating/side button while the expanded state keeps the current split-console behavior.

**Tech Stack:** FastAPI, Pydantic, existing Python subprocess runner, React, TypeScript, Vitest, Testing Library, CSS.

## Global Constraints

- Markdown 正文默认使用中文。
- 不触碰 `src-tauri/`。
- 不新增 `package.json` dependency。
- 不重构三栏 workbench。
- 不改变已有 API contract 语义；只新增 exercise check contract，并为 task `checks` 增加结构化语义。
- 保持 warm, restrained, editorial personal studio visual style.
- Frontend 改动后运行 `npm.cmd run typecheck`、`npm.cmd run test:frontend -- --run`、`npm.cmd run build:web`。
- Backend 或 API contract 相关改动后运行 `cd backend; python -m pytest -v`。

---

## File Structure

- Modify `content/courses/python-basics/course.json`: add structured `checks` to `change-greeting`.
- Modify `backend/app/schemas/course.py`: change `LessonTask.checks` element type to structured check objects.
- Modify `backend/app/services/content_repository.py`: expose a helper to fetch one task by course/lesson/task id.
- Create `backend/app/schemas/exercise.py`: request/response models for exercise checks.
- Create `backend/app/services/exercise_checker.py`: run task checks and return structured results.
- Create `backend/app/api/exercises.py`: FastAPI router for `POST /api/exercises/check`.
- Modify `backend/app/main.py`: include exercises router.
- Create `backend/tests/test_exercise_check_api.py`: backend contract tests.
- Modify `docs/contracts/api.md`: document new content check schema and exercise check endpoint.
- Modify `src/shared/api/types.ts`: add structured check and exercise-check API types.
- Modify `src/shared/api/client.ts`: add `checkExercise`.
- Modify `src/shared/api/client.test.ts`: add API client test.
- Modify `src/features/workbench/Workbench.tsx`: track loaded task context, show exercise feedback, call check API, clear stale feedback, refine run-history collapsed layout.
- Modify `src/features/workbench/Workbench.css`: style exercise feedback and compact collapsed run-history button.
- Modify `src/app/App.test.tsx`: add workbench interaction tests and update mock backend.

---

### Task 1: Backend Exercise Check Contract

**Files:**
- Modify: `content/courses/python-basics/course.json`
- Modify: `backend/app/schemas/course.py`
- Modify: `backend/app/services/content_repository.py`
- Create: `backend/app/schemas/exercise.py`
- Create: `backend/app/services/exercise_checker.py`
- Create: `backend/app/api/exercises.py`
- Modify: `backend/app/main.py`
- Test: `backend/tests/test_exercise_check_api.py`

**Interfaces:**
- Produces: `get_lesson_task(course_id: str, lesson_id: str, task_id: str) -> LessonTask`
- Produces: `check_exercise(request: ExerciseCheckRequest) -> ExerciseCheckResponse`
- Produces: `POST /api/exercises/check`

- [ ] **Step 1: Write failing backend API tests**

Add `backend/tests/test_exercise_check_api.py`:

```python
from fastapi.testclient import TestClient

from app.main import app


def test_exercise_check_passes_for_correct_task_solution():
    client = TestClient(app)

    response = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "change-greeting",
            "source": 'def hello_sample(sample_name):\n    return f"Hello, {sample_name}"\n',
        },
    )

    assert response.status_code == 200
    assert response.json() == {
        "passed": True,
        "summary": "练习检查通过。",
        "results": [
            {
                "id": "returns-sample-name",
                "title": "返回值包含 sample 名称",
                "passed": True,
                "message": "通过",
            }
        ],
    }


def test_exercise_check_returns_feedback_for_incorrect_solution():
    client = TestClient(app)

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
    body = response.json()
    assert body["passed"] is False
    assert body["summary"] == "还有 1 项需要调整。"
    assert body["results"] == [
        {
            "id": "returns-sample-name",
            "title": "返回值包含 sample 名称",
            "passed": False,
            "message": "确认函数返回值里保留传入的 sample 名称。",
        }
    ]


def test_exercise_check_returns_404_for_unknown_task():
    client = TestClient(app)

    response = client.post(
        "/api/exercises/check",
        json={
            "course_id": "python-basics",
            "lesson_id": "001-getting-started",
            "task_id": "missing-task",
            "source": "print('hello')\n",
        },
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Task not found"
```

- [ ] **Step 2: Run backend tests to verify RED**

Run: `cd backend; python -m pytest tests/test_exercise_check_api.py -v`

Expected: FAIL because `/api/exercises/check` does not exist.

- [ ] **Step 3: Implement backend models and content task lookup**

In `backend/app/schemas/course.py`, add:

```python
from typing import Literal


class LessonTaskCheck(BaseModel):
    id: str
    title: str
    kind: Literal["python_assertion"]
    code: str
    feedback: str
```

Change `LessonTask.checks` to:

```python
    checks: list[LessonTaskCheck] = Field(default_factory=list)
```

In `backend/app/services/content_repository.py`, import `LessonTask` and add:

```python
def get_lesson_task(course_id: str, lesson_id: str, task_id: str) -> LessonTask:
    detail = get_lesson_detail(course_id, lesson_id)
    for task in detail.tasks:
        if task.id == task_id:
            return task

    raise ContentNotFoundError("Task not found")
```

- [ ] **Step 4: Add structured check content**

Update `content/courses/python-basics/course.json` task:

```json
"checks": [
  {
    "id": "returns-sample-name",
    "title": "返回值包含 sample 名称",
    "kind": "python_assertion",
    "code": "assert 'BioSample-01' in hello_sample('BioSample-01')",
    "feedback": "确认函数返回值里保留传入的 sample 名称。"
  }
]
```

- [ ] **Step 5: Implement exercise schemas, service, and router**

Create `backend/app/schemas/exercise.py`:

```python
from pydantic import BaseModel


class ExerciseCheckRequest(BaseModel):
    course_id: str
    lesson_id: str
    task_id: str
    source: str


class ExerciseCheckResult(BaseModel):
    id: str
    title: str
    passed: bool
    message: str


class ExerciseCheckResponse(BaseModel):
    passed: bool
    summary: str
    results: list[ExerciseCheckResult]
```

Create `backend/app/services/exercise_checker.py`:

```python
from app.schemas.exercise import (
    ExerciseCheckRequest,
    ExerciseCheckResponse,
    ExerciseCheckResult,
)
from app.services.content_repository import get_lesson_task
from app.services.python_runner import run_python_source


def check_exercise(request: ExerciseCheckRequest) -> ExerciseCheckResponse:
    task = get_lesson_task(request.course_id, request.lesson_id, request.task_id)
    results: list[ExerciseCheckResult] = []

    if not request.source.strip():
        return ExerciseCheckResponse(
            passed=False,
            summary="还有 1 项需要调整。",
            results=[
                ExerciseCheckResult(
                    id="source-not-empty",
                    title="写下练习代码",
                    passed=False,
                    message="先写一点代码再检查。",
                )
            ],
        )

    for check in task.checks:
        if check.kind != "python_assertion":
            results.append(
                ExerciseCheckResult(
                    id=check.id,
                    title=check.title,
                    passed=False,
                    message="当前版本暂不支持这个检查类型。",
                )
            )
            continue

        result = run_python_source(
            f"{request.source.rstrip()}\n\n{check.code}\n",
            timeout_seconds=3.0,
        )
        passed = result.status == "ok"
        message = "通过" if passed else check.feedback
        results.append(
            ExerciseCheckResult(
                id=check.id,
                title=check.title,
                passed=passed,
                message=message,
            )
        )

    failed_count = sum(1 for result in results if not result.passed)
    return ExerciseCheckResponse(
        passed=failed_count == 0,
        summary="练习检查通过。" if failed_count == 0 else f"还有 {failed_count} 项需要调整。",
        results=results,
    )
```

Create `backend/app/api/exercises.py`:

```python
from fastapi import APIRouter, HTTPException

from app.schemas.exercise import ExerciseCheckRequest, ExerciseCheckResponse
from app.services.content_repository import ContentNotFoundError
from app.services.exercise_checker import check_exercise

router = APIRouter(prefix="/api/exercises", tags=["exercises"])


@router.post("/check", response_model=ExerciseCheckResponse)
def exercise_check(request: ExerciseCheckRequest) -> ExerciseCheckResponse:
    try:
        return check_exercise(request)
    except ContentNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
```

Update `backend/app/main.py`:

```python
from app.api.exercises import router as exercises_router

app.include_router(exercises_router)
```

- [ ] **Step 6: Run backend tests to verify GREEN**

Run: `cd backend; python -m pytest tests/test_exercise_check_api.py -v`

Expected: PASS.

- [ ] **Step 7: Update existing course API test**

Update `backend/tests/test_courses_api.py` expected task `checks` from `[]` to the structured object.

- [ ] **Step 8: Run course and exercise backend tests**

Run: `cd backend; python -m pytest tests/test_courses_api.py tests/test_exercise_check_api.py -v`

Expected: PASS.

---

### Task 2: API Contract and Shared Frontend Client

**Files:**
- Modify: `docs/contracts/api.md`
- Modify: `src/shared/api/types.ts`
- Modify: `src/shared/api/client.ts`
- Test: `src/shared/api/client.test.ts`

**Interfaces:**
- Consumes: `POST /api/exercises/check`
- Produces: `checkExercise(request: ExerciseCheckRequest): Promise<ExerciseCheckResponse>`

- [ ] **Step 1: Write failing frontend API client test**

In `src/shared/api/client.test.ts`, import `checkExercise` and add:

```typescript
it("checks an exercise solution", async () => {
  const fetchSpy = vi.spyOn(globalThis, "fetch").mockReturnValue(
    jsonResponse({
      passed: true,
      summary: "练习检查通过。",
      results: [
        {
          id: "returns-sample-name",
          title: "返回值包含 sample 名称",
          passed: true,
          message: "通过",
        },
      ],
    }),
  );

  const result = await checkExercise({
    course_id: "python-basics",
    lesson_id: "001-getting-started",
    task_id: "change-greeting",
    source: "def hello_sample(sample_name):\n    return sample_name\n",
  });

  expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/exercises/check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      course_id: "python-basics",
      lesson_id: "001-getting-started",
      task_id: "change-greeting",
      source: "def hello_sample(sample_name):\n    return sample_name\n",
    }),
  });
  expect(result.passed).toBe(true);
});
```

- [ ] **Step 2: Run frontend client test to verify RED**

Run: `npm.cmd run test:frontend -- --run src/shared/api/client.test.ts`

Expected: FAIL because `checkExercise` is not exported.

- [ ] **Step 3: Add frontend types**

In `src/shared/api/types.ts`, add:

```typescript
export interface LessonTaskCheck {
  id: string;
  title: string;
  kind: "python_assertion";
  code: string;
  feedback: string;
}
```

Change `LessonTask.checks` to:

```typescript
  checks: LessonTaskCheck[];
```

Add:

```typescript
export interface ExerciseCheckRequest {
  course_id: string;
  lesson_id: string;
  task_id: string;
  source: string;
}

export interface ExerciseCheckResult {
  id: string;
  title: string;
  passed: boolean;
  message: string;
}

export interface ExerciseCheckResponse {
  passed: boolean;
  summary: string;
  results: ExerciseCheckResult[];
}
```

- [ ] **Step 4: Add `checkExercise` client**

In `src/shared/api/client.ts`, import the new types and add:

```typescript
export async function checkExercise(
  request: ExerciseCheckRequest,
): Promise<ExerciseCheckResponse> {
  const response = await fetch(`${API_BASE_URL}/api/exercises/check`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`练习检查请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<ExerciseCheckResponse>;
}
```

- [ ] **Step 5: Run frontend client test to verify GREEN**

Run: `npm.cmd run test:frontend -- --run src/shared/api/client.test.ts`

Expected: PASS.

- [ ] **Step 6: Update API contract docs**

In `docs/contracts/api.md`, document:

- Structured `checks` object in Lesson Detail.
- `POST /api/exercises/check` request/response.
- `404` behavior for unknown task.

---

### Task 3: Workbench Exercise Feedback and Run-History Collapse Refinement

**Files:**
- Modify: `src/app/App.test.tsx`
- Modify: `src/features/workbench/Workbench.tsx`
- Modify: `src/features/workbench/Workbench.css`

**Interfaces:**
- Consumes: `checkExercise(request)`
- Consumes: `LessonTask.checks: LessonTaskCheck[]`

- [ ] **Step 1: Update mock lesson details with structured checks**

In `src/app/App.test.tsx`, change task `checks: []` to:

```typescript
checks: [
  {
    id: "prints-motif-count",
    title: "输出 motif 次数",
    kind: "python_assertion",
    code: "assert sequence.count(motif) == 2",
    feedback: "确认代码仍然统计 ATG 出现的次数。",
  },
],
```

- [ ] **Step 2: Add failing workbench test for checking a loaded exercise**

Add:

```typescript
it("checks a loaded exercise and shows feedback", async () => {
  const user = userEvent.setup();
  const fetchSpy = mockBackend({
    exerciseCheckResponse: {
      passed: true,
      summary: "练习检查通过。",
      results: [
        {
          id: "prints-motif-count",
          title: "输出 motif 次数",
          passed: true,
          message: "通过",
        },
      ],
    },
  });

  render(<App />);

  await user.click(screen.getByRole("button", { name: "打开课程导航" }));
  await user.click(screen.getByRole("tab", { name: "生物信息学" }));
  await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
  await user.click(await screen.findByRole("button", { name: "载入练习" }));

  await user.click(screen.getByRole("button", { name: "检查练习" }));

  const feedback = await screen.findByRole("region", { name: "练习反馈" });
  expect(feedback).toHaveTextContent("练习检查通过。");
  expect(feedback).toHaveTextContent("输出 motif 次数");
  expect(feedback).toHaveTextContent("通过");
  expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/exercises/check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      course_id: "bioinformatics-basics",
      lesson_id: "001-fasta-intro",
      task_id: "count-motif",
      source: lessonDetailResponse.tasks[0].starter_code,
    }),
  });
});
```

- [ ] **Step 3: Add failing test for clearing stale feedback after editing**

Add:

```typescript
it("clears exercise feedback after editing the checked source", async () => {
  const user = userEvent.setup();
  mockBackend({
    exerciseCheckResponse: {
      passed: false,
      summary: "还有 1 项需要调整。",
      results: [
        {
          id: "prints-motif-count",
          title: "输出 motif 次数",
          passed: false,
          message: "确认代码仍然统计 ATG 出现的次数。",
        },
      ],
    },
  });

  render(<App />);

  await user.click(screen.getByRole("button", { name: "打开课程导航" }));
  await user.click(screen.getByRole("tab", { name: "生物信息学" }));
  await user.click(screen.getByRole("button", { name: /FASTA 序列入门/i }));
  await user.click(await screen.findByRole("button", { name: "载入练习" }));
  await user.click(screen.getByRole("button", { name: "检查练习" }));

  expect(await screen.findByText("还有 1 项需要调整。")).toBeInTheDocument();

  await user.type(screen.getByRole("textbox", { name: /python code editor/i }), "\nprint('again')");

  expect(screen.queryByText("还有 1 项需要调整。")).not.toBeInTheDocument();
  expect(screen.getByText("待检查")).toBeInTheDocument();
});
```

- [ ] **Step 4: Add failing test for collapsed run-history not taking console grid width**

Add:

```typescript
it("collapses run history into a compact button without reserving console width", async () => {
  mockBackend();

  const { container } = render(<App />);

  const toggle = await screen.findByRole("button", { name: /最近运行/ });
  const runConsole = container.querySelector(".run-console");
  const runHistory = screen.getByRole("region", { name: "最近运行" });

  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(runConsole).toHaveClass("history-collapsed");
  expect(runHistory).toHaveClass("collapsed");
});
```

- [ ] **Step 5: Run workbench tests to verify RED**

Run: `npm.cmd run test:frontend -- --run src/app/App.test.tsx`

Expected: FAIL because exercise check UI/client integration and `history-collapsed` class do not exist.

- [ ] **Step 6: Update mock backend**

Extend `MockBackendOptions`:

```typescript
exerciseCheckResponse?: {
  passed: boolean;
  summary: string;
  results: Array<{
    id: string;
    title: string;
    passed: boolean;
    message: string;
  }>;
};
```

Add route:

```typescript
if (url.endsWith("/api/exercises/check")) {
  return jsonResponse(
    options.exerciseCheckResponse ?? {
      passed: true,
      summary: "练习检查通过。",
      results: [],
    },
  );
}
```

- [ ] **Step 7: Implement workbench state and check action**

In `Workbench.tsx`:

- Import `checkExercise`.
- Import `ExerciseCheckResponse`.
- Add task context state:

```typescript
interface ActiveTaskContext {
  courseId: string;
  lessonId: string;
  taskId: string;
}
```

- Add state:

```typescript
const [activeTaskContext, setActiveTaskContext] = useState<ActiveTaskContext | null>(null);
const [exerciseCheckState, setExerciseCheckState] =
  useState<"idle" | "checking" | "passed" | "failed" | "error">("idle");
const [exerciseCheckResult, setExerciseCheckResult] = useState<ExerciseCheckResponse | null>(null);
const [exerciseCheckError, setExerciseCheckError] = useState<string | null>(null);
```

- Extend `loadSourceToEditor` to accept optional task context, reset feedback, and set context only for tasks.
- In `载入练习`, call `loadSourceToEditor(task.starter_code, task.id, "task", { courseId: activeTrack.id, lessonId: drawerLesson.id, taskId: task.id })`.
- On editor change, set check result to null and check state to idle when source is a task.
- Add `checkCurrentExercise()` that calls `checkExercise`.

- [ ] **Step 8: Render exercise feedback**

In `Workbench.tsx`, add a feedback section near the output/history console:

```tsx
{editorSourceKind === "task" && activeTaskContext ? (
  <section className={`exercise-feedback ${exerciseCheckState}`} aria-label="练习反馈">
    <div className="exercise-feedback-header">
      <span>练习反馈</span>
      <span className="exercise-feedback-state">{exerciseFeedbackLabel}</span>
    </div>
    <button
      className="exercise-check-button"
      type="button"
      disabled={exerciseCheckState === "checking"}
      onClick={() => {
        void checkCurrentExercise();
      }}
    >
      {exerciseCheckState === "checking" ? "检查中" : "检查练习"}
    </button>
    <p>{exerciseCheckError ?? exerciseCheckResult?.summary ?? "待检查"}</p>
    {exerciseCheckResult ? (
      <ul className="exercise-check-list">
        {exerciseCheckResult.results.map((result) => (
          <li key={result.id} className={result.passed ? "passed" : "failed"}>
            <span>{result.title}</span>
            <span>{result.message}</span>
          </li>
        ))}
      </ul>
    ) : null}
  </section>
) : null}
```

- [ ] **Step 9: Refine run-history collapsed layout**

In `Workbench.tsx`, change run console class:

```tsx
<div
  className={`run-console${isRunHistoryOpen ? " history-open" : " history-collapsed"}${editorSourceKind === "task" ? " with-feedback" : ""}`}
>
```

In `Workbench.css`:

```css
.run-console.history-collapsed {
  grid-template-columns: minmax(0, 1fr);
}

.run-console.history-collapsed .run-history {
  position: absolute;
  right: 58px;
  bottom: 18px;
  width: 154px;
  z-index: 8;
}
```

Keep `.run-console.history-open` as the current expanded split.

- [ ] **Step 10: Style exercise feedback**

Add compact CSS using existing paper, charcoal, coral, border, and radius tokens. Keep radius `4px` to `8px`, no gradients, no nested cards.

- [ ] **Step 11: Run workbench tests to verify GREEN**

Run: `npm.cmd run test:frontend -- --run src/app/App.test.tsx`

Expected: PASS.

---

### Task 4: Full Verification and Cleanup

**Files:**
- All files changed above.

**Interfaces:**
- Verifies all frontend/backend/API/content changes together.

- [ ] **Step 1: Run frontend typecheck**

Run: `npm.cmd run typecheck`

Expected: exit 0.

- [ ] **Step 2: Run frontend tests**

Run: `npm.cmd run test:frontend -- --run`

Expected: all tests pass.

- [ ] **Step 3: Run web build**

Run: `npm.cmd run build:web`

Expected: exit 0.

- [ ] **Step 4: Run backend tests**

Run: `cd backend; python -m pytest -v`

Expected: all tests pass; existing Starlette/httpx deprecation warning may remain.

- [ ] **Step 5: Run whitespace check**

Run: `git diff --check`

Expected: no output.

- [ ] **Step 6: Review diff**

Run: `git diff --stat` and `git diff --name-only`

Expected: only planned files changed; no `src-tauri/` changes.
