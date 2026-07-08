# Learning Progress MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add local SQLite-backed learning progress so lessons can move from not started to in progress to completed in the workbench.

**Architecture:** Backend owns persisted progress through a focused SQLite service and `/api/progress` router. Frontend loads course catalog and progress separately, merges them in Workbench state, and updates progress through explicit lesson actions.

**Tech Stack:** FastAPI, Pydantic, SQLite, React, TypeScript, Vitest, Testing Library.

## Global Constraints

- Do not touch `src-tauri/`.
- Do not add `package.json` dependencies.
- Do not restructure the three-column workbench.
- Do not change existing API contract semantics; only add progress contract.
- Do not change content schema.
- Markdown documentation body uses Chinese; code identifiers and API names may remain English.

---

### Task 1: Backend Progress Service And API

**Files:**
- Create: `backend/app/schemas/progress.py`
- Create: `backend/app/services/progress_repository.py`
- Create: `backend/app/api/progress.py`
- Create: `backend/tests/test_progress_repository.py`
- Create: `backend/tests/test_progress_api.py`
- Modify: `backend/app/schemas/__init__.py`
- Modify: `backend/app/main.py`
- Modify: `docs/contracts/api.md`

**Interfaces:**
- Produces: `LearningProgressStatus = Literal["not_started", "in_progress", "completed"]`
- Produces: `LearningProgressItem(course_id: str, lesson_id: str, status: LearningProgressStatus, updated_at: str)`
- Produces: `LearningProgressResponse(items: list[LearningProgressItem])`
- Produces: `UpdateLearningProgressRequest(status: LearningProgressStatus)`
- Produces: `list_progress(db_path: Path) -> list[LearningProgressItem]`
- Produces: `set_lesson_progress(db_path: Path, course_id: str, lesson_id: str, status: LearningProgressStatus) -> LearningProgressItem`
- Produces: `GET /api/progress`
- Produces: `PUT /api/progress/{course_id}/{lesson_id}`

- [ ] **Step 1: Write failing repository tests**

Add `backend/tests/test_progress_repository.py`:

```python
from pathlib import Path

from app.services.database import initialize_database
from app.services.progress_repository import list_progress, set_lesson_progress


def test_set_lesson_progress_upserts_and_lists_items(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    first = set_lesson_progress(
        db_path,
        "python-basics",
        "001-getting-started",
        "in_progress",
    )
    second = set_lesson_progress(
        db_path,
        "python-basics",
        "001-getting-started",
        "completed",
    )

    assert first.course_id == "python-basics"
    assert first.lesson_id == "001-getting-started"
    assert first.status == "in_progress"
    assert second.status == "completed"
    assert second.updated_at
    assert list_progress(db_path) == [second]
```

- [ ] **Step 2: Verify repository test fails**

Run:

```powershell
cd backend
python -m pytest tests/test_progress_repository.py -v
```

Expected: FAIL because `app.services.progress_repository` does not exist.

- [ ] **Step 3: Implement schemas and repository**

Create `backend/app/schemas/progress.py`:

```python
from typing import Literal

from pydantic import BaseModel, Field

LearningProgressStatus = Literal["not_started", "in_progress", "completed"]


class LearningProgressItem(BaseModel):
    course_id: str
    lesson_id: str
    status: LearningProgressStatus
    updated_at: str


class LearningProgressResponse(BaseModel):
    items: list[LearningProgressItem] = Field(default_factory=list)


class UpdateLearningProgressRequest(BaseModel):
    status: LearningProgressStatus
```

Create `backend/app/services/progress_repository.py`:

```python
import sqlite3
from pathlib import Path

from app.schemas.progress import LearningProgressItem, LearningProgressStatus


def list_progress(db_path: Path) -> list[LearningProgressItem]:
    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        rows = connection.execute(
            """
            select course_id, lesson_id, status, updated_at
            from learning_progress
            order by course_id, lesson_id
            """
        ).fetchall()

    return [LearningProgressItem(**dict(row)) for row in rows]


def set_lesson_progress(
    db_path: Path,
    course_id: str,
    lesson_id: str,
    status: LearningProgressStatus,
) -> LearningProgressItem:
    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(
            """
            insert into learning_progress (course_id, lesson_id, status, updated_at)
            values (?, ?, ?, current_timestamp)
            on conflict(course_id, lesson_id) do update set
                status = excluded.status,
                updated_at = current_timestamp
            returning course_id, lesson_id, status, updated_at
            """,
            (course_id, lesson_id, status),
        ).fetchone()

    if row is None:
        raise RuntimeError("Learning progress update did not return a row")

    return LearningProgressItem(**dict(row))
```

- [ ] **Step 4: Run repository test to verify pass**

Run:

```powershell
cd backend
python -m pytest tests/test_progress_repository.py -v
```

Expected: PASS.

- [ ] **Step 5: Write failing API tests**

Add `backend/tests/test_progress_api.py`:

```python
from fastapi.testclient import TestClient

from app.main import app


def test_progress_api_lists_and_updates_lesson_progress():
    client = TestClient(app)

    update = client.put(
        "/api/progress/python-basics/001-getting-started",
        json={"status": "completed"},
    )
    listing = client.get("/api/progress")

    assert update.status_code == 200
    assert update.json()["course_id"] == "python-basics"
    assert update.json()["lesson_id"] == "001-getting-started"
    assert update.json()["status"] == "completed"
    assert update.json()["updated_at"]
    assert listing.status_code == 200
    assert any(
        item["course_id"] == "python-basics"
        and item["lesson_id"] == "001-getting-started"
        and item["status"] == "completed"
        for item in listing.json()["items"]
    )


def test_progress_api_returns_404_for_unknown_lesson():
    client = TestClient(app)

    response = client.put(
        "/api/progress/python-basics/missing",
        json={"status": "in_progress"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Lesson not found"


def test_progress_api_rejects_invalid_status():
    client = TestClient(app)

    response = client.put(
        "/api/progress/python-basics/001-getting-started",
        json={"status": "paused"},
    )

    assert response.status_code == 422
```

- [ ] **Step 6: Verify API tests fail**

Run:

```powershell
cd backend
python -m pytest tests/test_progress_api.py -v
```

Expected: FAIL because `/api/progress` does not exist.

- [ ] **Step 7: Implement API router and wire app**

Create `backend/app/api/progress.py`:

```python
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.schemas.progress import (
    LearningProgressItem,
    LearningProgressResponse,
    UpdateLearningProgressRequest,
)
from app.services.content_repository import ContentNotFoundError, get_lesson_detail
from app.services.database import initialize_database
from app.services.progress_repository import list_progress, set_lesson_progress

DEFAULT_DB_PATH = Path(__file__).resolve().parents[3] / ".local" / "learning.sqlite3"

router = APIRouter(prefix="/api/progress", tags=["progress"])


@router.get("", response_model=LearningProgressResponse)
def progress_list() -> LearningProgressResponse:
    initialize_database(DEFAULT_DB_PATH)
    return LearningProgressResponse(items=list_progress(DEFAULT_DB_PATH))


@router.put("/{course_id}/{lesson_id}", response_model=LearningProgressItem)
def progress_update(
    course_id: str,
    lesson_id: str,
    request: UpdateLearningProgressRequest,
) -> LearningProgressItem:
    try:
        get_lesson_detail(course_id, lesson_id)
    except ContentNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    initialize_database(DEFAULT_DB_PATH)
    return set_lesson_progress(DEFAULT_DB_PATH, course_id, lesson_id, request.status)
```

Modify `backend/app/main.py` to import and include `progress_router`, and add `PUT` to CORS methods.

- [ ] **Step 8: Run backend progress tests**

Run:

```powershell
cd backend
python -m pytest tests/test_progress_repository.py tests/test_progress_api.py -v
```

Expected: PASS.

- [ ] **Step 9: Update docs contract**

Append a `Learning Progress` section to `docs/contracts/api.md` documenting `GET /api/progress`, `PUT /api/progress/{course_id}/{lesson_id}`, status values, `404`, and validation errors.

- [ ] **Step 10: Commit backend progress API**

Run:

```powershell
git add backend/app backend/tests docs/contracts/api.md
git commit -m "Add learning progress API"
```

### Task 2: Shared API Types And Client

**Files:**
- Modify: `src/shared/api/types.ts`
- Modify: `src/shared/api/client.ts`

**Interfaces:**
- Consumes: `GET /api/progress`
- Consumes: `PUT /api/progress/{course_id}/{lesson_id}`
- Produces: `fetchLearningProgress(): Promise<LearningProgressResponse>`
- Produces: `updateLessonProgress(courseId: string, lessonId: string, status: LearningProgressStatus): Promise<LearningProgressItem>`

- [ ] **Step 1: Add TypeScript types**

Append to `src/shared/api/types.ts`:

```ts
export type LearningProgressStatus = "not_started" | "in_progress" | "completed";

export interface LearningProgressItem {
  course_id: string;
  lesson_id: string;
  status: LearningProgressStatus;
  updated_at: string;
}

export interface LearningProgressResponse {
  items: LearningProgressItem[];
}

export interface UpdateLearningProgressRequest {
  status: LearningProgressStatus;
}
```

- [ ] **Step 2: Add client methods**

Modify imports and append to `src/shared/api/client.ts`:

```ts
export async function fetchLearningProgress(): Promise<LearningProgressResponse> {
  const response = await fetch(`${API_BASE_URL}/api/progress`);

  if (!response.ok) {
    throw new Error(`学习进度请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<LearningProgressResponse>;
}

export async function updateLessonProgress(
  courseId: string,
  lessonId: string,
  status: LearningProgressStatus,
): Promise<LearningProgressItem> {
  const request: UpdateLearningProgressRequest = { status };
  const response = await fetch(`${API_BASE_URL}/api/progress/${courseId}/${lessonId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`学习进度更新失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<LearningProgressItem>;
}
```

- [ ] **Step 3: Run typecheck**

Run:

```powershell
npm.cmd run typecheck
```

Expected: PASS.

- [ ] **Step 4: Commit shared API progress client**

Run:

```powershell
git add src/shared/api
git commit -m "Add learning progress API client"
```

### Task 3: Workbench Progress UI

**Files:**
- Modify: `src/app/App.test.tsx`
- Modify: `src/features/workbench/Workbench.tsx`
- Modify: `src/features/workbench/Workbench.css`

**Interfaces:**
- Consumes: `fetchLearningProgress()`
- Consumes: `updateLessonProgress(courseId, lessonId, status)`
- Produces: course drawer progress computed from local progress state.

- [ ] **Step 1: Write failing frontend tests**

Add tests to `src/app/App.test.tsx`:

```ts
it("shows saved learning progress in the course drawer", async () => {
  const user = userEvent.setup();
  mockBackend();

  render(<App />);

  await user.click(screen.getByRole("button", { name: "鎵撳紑璇剧▼瀵艰埅" }));

  await waitFor(() => {
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
  });
  expect(screen.getByRole("button", { name: /绗竴娈?Python 浠ｇ爜/i })).toHaveTextContent(
    "宸插畬鎴?,
  );
});

it("marks an opened lesson as in progress and then completed", async () => {
  const user = userEvent.setup();
  const fetchSpy = mockBackend({ progressItems: [] });

  render(<App />);

  await user.click(screen.getByRole("button", { name: "鎵撳紑璇剧▼瀵艰埅" }));
  await user.click(screen.getByRole("button", { name: /绗竴娈?Python 浠ｇ爜/i }));

  await waitFor(() => {
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/progress/python-basics/001-getting-started",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "in_progress" }),
      },
    );
  });

  await user.click(await screen.findByRole("button", { name: "鏍囪瀹屾垚" }));

  expect(fetchSpy).toHaveBeenCalledWith(
    "http://127.0.0.1:8765/api/progress/python-basics/001-getting-started",
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed" }),
    },
  );
});
```

- [ ] **Step 2: Verify frontend tests fail**

Run:

```powershell
npm.cmd run test:frontend -- --run src/app/App.test.tsx
```

Expected: FAIL because `/api/progress` is not requested and no progress UI exists.

- [ ] **Step 3: Implement progress state and UI**

In `Workbench.tsx`:

- Import `fetchLearningProgress`, `updateLessonProgress`, and progress types.
- Add state for `learningProgress`, `progressError`, and `updatingProgressKey`.
- Fetch progress on mount.
- Add helpers:
  - `progressKey(courseId, lessonId)`
  - `getLessonProgressStatus(courseId, lessonId)`
  - `getLessonStatusLabel(status, fallback)`
  - `setProgress(courseId, lessonId, status)`
- In course progress, count lessons with status `completed`.
- In lesson rows, render progress-derived status labels.
- In lesson detail, render status text and an action button.
- In `openLessonDetail`, after detail opens, set `in_progress` only if no progress item exists.

In `Workbench.css`:

- Add restrained styles for `.lesson-progress-actions`, `.lesson-progress-status`, and `.progress-error`.

- [ ] **Step 4: Run frontend tests**

Run:

```powershell
npm.cmd run test:frontend -- --run src/app/App.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit frontend progress UI**

Run:

```powershell
git add src/app/App.test.tsx src/features/workbench/Workbench.tsx src/features/workbench/Workbench.css
git commit -m "Wire learning progress into workbench"
```

### Task 4: Final Verification

**Files:**
- No new files.

**Interfaces:**
- Consumes all previous task outputs.

- [ ] **Step 1: Run frontend verification**

Run:

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
```

Expected: PASS.

- [ ] **Step 2: Run backend verification**

Run:

```powershell
cd backend
python -m pytest -v
```

Expected: PASS. If Windows temp/cache directories are locked, rerun with unique `.codex-logs` temp and cache paths.

- [ ] **Step 3: Check git status**

Run:

```powershell
git status --short --branch
```

Expected: clean worktree on `feature/learning-progress-mvp`.
