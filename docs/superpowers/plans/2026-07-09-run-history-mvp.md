# Run History MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 保存每次 workbench Python 运行尝试，并在当前 editor 文件下展示最近运行历史。

**Architecture:** 后端复用本地 SQLite，将 `POST /api/python/run` 的可选 `lesson_id` 作为历史归属键，新增 repository 和查询 endpoint。前端在 shared API 中扩展请求类型和查询函数，Workbench 在输出区域下方加载、刷新和载回最近 5 条记录。

**Tech Stack:** FastAPI, Pydantic, sqlite3, pytest, React, TypeScript, Vitest, Testing Library.

## Global Constraints

- 不触碰 `src-tauri/`。
- 不新增 `package.json` dependency。
- 不重构三栏 workbench。
- 不改变已有 API contract 语义；只扩展 `PythonRunRequest` 的可选字段并新增 run-history contract。
- 不改变 `content/` schema。
- Markdown 正文默认使用中文，代码标识符保留英文。

---

## File Structure

- Create `backend/app/schemas/run_history.py`: 定义 `RunHistoryItem` 和 `RunHistoryResponse`。
- Create `backend/app/services/run_history_repository.py`: 负责保存和读取 `code_run_history`。
- Modify `backend/app/services/database.py`: 为既有 `code_run_history` 表补充 `status`、`error_type`、`error_message` 列。
- Modify `backend/app/schemas/python_run.py`: `PythonRunRequest` 增加可选 `lesson_id`。
- Modify `backend/app/api/python_run.py`: 保存带 `lesson_id` 的运行历史，并提供 `GET /api/python/run-history`。
- Create `backend/tests/test_run_history_repository.py`: 覆盖 repository 存取、过滤和限制。
- Create `backend/tests/test_run_history_api.py`: 覆盖 run endpoint 保存历史与 history endpoint 查询。
- Modify `docs/contracts/api.md`: 增加运行历史 contract，记录 `PythonRunRequest.lesson_id` 可选字段。
- Modify `src/shared/api/types.ts`: 增加 run history 类型，扩展 `PythonRunRequest`。
- Modify `src/shared/api/client.ts`: 增加 `fetchRunHistory`。
- Modify `src/shared/api/client.test.ts`: 覆盖 `lesson_id` 请求体和 history URL。
- Modify `src/features/workbench/Workbench.tsx`: 运行时带 `editorFileId`，加载、刷新、渲染、载回历史。
- Modify `src/features/workbench/Workbench.css`: 为历史列表增加克制样式。
- Modify `src/app/App.test.tsx`: 覆盖 workbench 历史加载、运行后刷新、点击载回。

---

### Task 1: Backend Run History Repository

**Files:**
- Create: `backend/app/schemas/run_history.py`
- Create: `backend/app/services/run_history_repository.py`
- Modify: `backend/app/services/database.py`
- Test: `backend/tests/test_run_history_repository.py`

**Interfaces:**
- Consumes: `PythonRunResponse` from `app.schemas.python_run`
- Produces:
  - `RunHistoryItem`
  - `RunHistoryResponse`
  - `record_run_history(db_path: Path, lesson_id: str, source: str, result: PythonRunResponse) -> RunHistoryItem`
  - `list_run_history(db_path: Path, lesson_id: str | None = None, limit: int = 5) -> list[RunHistoryItem]`

- [ ] **Step 1: Write failing repository tests**

```python
from pathlib import Path

from app.schemas.python_run import PythonRunError, PythonRunResponse
from app.services.database import initialize_database
from app.services.run_history_repository import list_run_history, record_run_history


def test_record_run_history_saves_result_details(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    item = record_run_history(
        db_path,
        lesson_id="count-motif",
        source="print('ACGT')",
        result=PythonRunResponse(status="ok", stdout="ACGT\n", stderr="", error=None),
    )

    assert item.id > 0
    assert item.lesson_id == "count-motif"
    assert item.status == "ok"
    assert item.source == "print('ACGT')"
    assert item.stdout == "ACGT\n"
    assert item.stderr == ""
    assert item.error_type is None
    assert item.error_message is None
    assert item.created_at


def test_list_run_history_filters_by_lesson_and_limit(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    record_run_history(db_path, "one", "print(1)", PythonRunResponse(status="ok", stdout="1\n"))
    record_run_history(db_path, "two", "print(2)", PythonRunResponse(status="ok", stdout="2\n"))
    record_run_history(db_path, "one", "print(3)", PythonRunResponse(status="ok", stdout="3\n"))

    items = list_run_history(db_path, lesson_id="one", limit=1)

    assert len(items) == 1
    assert items[0].lesson_id == "one"
    assert items[0].source == "print(3)"


def test_record_run_history_saves_error_summary(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)

    item = record_run_history(
        db_path,
        "loops",
        "raise RuntimeError('bad')",
        PythonRunResponse(
            status="error",
            stdout="",
            stderr="Traceback...",
            error=PythonRunError(type="RuntimeError", message="bad"),
        ),
    )

    assert item.status == "error"
    assert item.error_type == "RuntimeError"
    assert item.error_message == "bad"
```

- [ ] **Step 2: Run repository tests to verify red**

Run:

```powershell
cd backend
python -m pytest -v tests/test_run_history_repository.py
```

Expected: FAIL because `app.services.run_history_repository` does not exist.

- [ ] **Step 3: Implement schema, migration, and repository**

Add `backend/app/schemas/run_history.py`:

```python
from typing import Literal

from pydantic import BaseModel


class RunHistoryItem(BaseModel):
    id: int
    lesson_id: str | None
    status: Literal["ok", "error", "timeout", "empty"]
    source: str
    stdout: str
    stderr: str
    error_type: str | None = None
    error_message: str | None = None
    created_at: str


class RunHistoryResponse(BaseModel):
    items: list[RunHistoryItem]
```

Extend `initialize_database` with additive migration:

```python
def _ensure_column(connection: sqlite3.Connection, table: str, column: str, definition: str) -> None:
    columns = {row[1] for row in connection.execute(f"pragma table_info({table})")}
    if column not in columns:
        connection.execute(f"alter table {table} add column {column} {definition}")
```

Call it after `create table if not exists code_run_history`:

```python
        _ensure_column(connection, "code_run_history", "status", "text not null default 'ok'")
        _ensure_column(connection, "code_run_history", "error_type", "text")
        _ensure_column(connection, "code_run_history", "error_message", "text")
```

Add `backend/app/services/run_history_repository.py`:

```python
import sqlite3
from pathlib import Path

from app.schemas.python_run import PythonRunResponse
from app.schemas.run_history import RunHistoryItem


def record_run_history(
    db_path: Path,
    lesson_id: str,
    source: str,
    result: PythonRunResponse,
) -> RunHistoryItem:
    error_type = result.error.type if result.error else None
    error_message = result.error.message if result.error else None
    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(
            """
            insert into code_run_history (
                lesson_id, source, stdout, stderr, status, error_type, error_message, created_at
            )
            values (?, ?, ?, ?, ?, ?, ?, current_timestamp)
            returning id, lesson_id, status, source, stdout, stderr, error_type, error_message, created_at
            """,
            (
                lesson_id,
                source,
                result.stdout,
                result.stderr,
                result.status,
                error_type,
                error_message,
            ),
        ).fetchone()

    if row is None:
        raise RuntimeError("Run history insert did not return a row")

    return RunHistoryItem(**dict(row))


def list_run_history(
    db_path: Path,
    lesson_id: str | None = None,
    limit: int = 5,
) -> list[RunHistoryItem]:
    bounded_limit = max(1, min(limit, 20))
    params: tuple[object, ...]
    where_clause = ""
    if lesson_id:
        where_clause = "where lesson_id = ?"
        params = (lesson_id, bounded_limit)
    else:
        params = (bounded_limit,)

    with sqlite3.connect(db_path) as connection:
        connection.row_factory = sqlite3.Row
        rows = connection.execute(
            f"""
            select id, lesson_id, status, source, stdout, stderr, error_type, error_message, created_at
            from code_run_history
            {where_clause}
            order by id desc
            limit ?
            """,
            params,
        ).fetchall()

    return [RunHistoryItem(**dict(row)) for row in rows]
```

- [ ] **Step 4: Run repository tests to verify green**

Run:

```powershell
cd backend
python -m pytest -v tests/test_run_history_repository.py
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add backend/app/schemas/run_history.py backend/app/services/run_history_repository.py backend/app/services/database.py backend/tests/test_run_history_repository.py
git commit -m "Add run history repository"
```

---

### Task 2: Backend API Contract

**Files:**
- Modify: `backend/app/schemas/python_run.py`
- Modify: `backend/app/api/python_run.py`
- Create: `backend/tests/test_run_history_api.py`
- Modify: `docs/contracts/api.md`

**Interfaces:**
- Consumes: `record_run_history`, `list_run_history`, `RunHistoryResponse`
- Produces:
  - `PythonRunRequest.lesson_id: str | None = None`
  - `GET /api/python/run-history?lesson_id=<id>&limit=5`

- [ ] **Step 1: Write failing API tests**

```python
from pathlib import Path

from fastapi.testclient import TestClient

from app.api import python_run
from app.main import app
from app.services.database import initialize_database


def test_run_python_saves_history_when_lesson_id_is_provided(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    python_run.DEFAULT_DB_PATH = db_path
    client = TestClient(app)

    response = client.post(
        "/api/python/run",
        json={"lesson_id": "count-motif", "source": "print('ACGT')"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "ok"

    history_response = client.get("/api/python/run-history?lesson_id=count-motif&limit=5")
    assert history_response.status_code == 200
    assert history_response.json()["items"][0]["lesson_id"] == "count-motif"
    assert history_response.json()["items"][0]["source"] == "print('ACGT')"
    assert history_response.json()["items"][0]["stdout"] == "ACGT\n"


def test_run_python_without_lesson_id_does_not_require_history(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    python_run.DEFAULT_DB_PATH = db_path
    client = TestClient(app)

    response = client.post("/api/python/run", json={"source": "print('loose')"})

    assert response.status_code == 200
    history_response = client.get("/api/python/run-history?limit=5")
    assert history_response.json()["items"] == []


def test_run_history_endpoint_limits_results(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"
    initialize_database(db_path)
    python_run.DEFAULT_DB_PATH = db_path
    client = TestClient(app)

    client.post("/api/python/run", json={"lesson_id": "loops", "source": "print(1)"})
    client.post("/api/python/run", json={"lesson_id": "loops", "source": "print(2)"})

    response = client.get("/api/python/run-history?lesson_id=loops&limit=1")

    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) == 1
    assert items[0]["source"] == "print(2)"
```

- [ ] **Step 2: Run API tests to verify red**

Run:

```powershell
cd backend
python -m pytest -v tests/test_run_history_api.py
```

Expected: FAIL because `/api/python/run-history` does not exist and request schema has no `lesson_id`.

- [ ] **Step 3: Implement API**

Update `PythonRunRequest`:

```python
class PythonRunRequest(BaseModel):
    source: str
    stdin: str = ""
    timeout_seconds: float = Field(default=3.0, gt=0, le=10)
    lesson_id: str | None = None
```

Update `backend/app/api/python_run.py`:

```python
from pathlib import Path

from fastapi import APIRouter, Query

from app.schemas.python_run import PythonRunRequest, PythonRunResponse
from app.schemas.run_history import RunHistoryResponse
from app.services.database import initialize_database
from app.services.python_runner import run_python_source
from app.services.run_history_repository import list_run_history, record_run_history

DEFAULT_DB_PATH = Path(__file__).resolve().parents[3] / ".local" / "learning.sqlite3"

router = APIRouter(prefix="/api/python", tags=["python"])


@router.post("/run", response_model=PythonRunResponse)
def run_python(request: PythonRunRequest) -> PythonRunResponse:
    result = run_python_source(
        request.source,
        stdin=request.stdin,
        timeout_seconds=request.timeout_seconds,
    )
    if request.lesson_id:
        try:
            initialize_database(DEFAULT_DB_PATH)
            record_run_history(DEFAULT_DB_PATH, request.lesson_id, request.source, result)
        except Exception:
            pass
    return result


@router.get("/run-history", response_model=RunHistoryResponse)
def run_history(
    lesson_id: str | None = None,
    limit: int = Query(default=5, ge=1, le=20),
) -> RunHistoryResponse:
    initialize_database(DEFAULT_DB_PATH)
    return RunHistoryResponse(items=list_run_history(DEFAULT_DB_PATH, lesson_id=lesson_id, limit=limit))
```

Update `docs/contracts/api.md` with:

````markdown
### Run Python Code

Request adds optional `lesson_id`.

```json
{
  "source": "print('hello')",
  "stdin": "",
  "timeout_seconds": 3,
  "lesson_id": "001-getting-started"
}
```

### Run History

`GET /api/python/run-history?lesson_id=001-getting-started&limit=5`

Response:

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
````

- [ ] **Step 4: Run API tests to verify green**

Run:

```powershell
cd backend
python -m pytest -v tests/test_run_history_api.py
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add backend/app/schemas/python_run.py backend/app/api/python_run.py backend/tests/test_run_history_api.py docs/contracts/api.md
git commit -m "Expose run history API"
```

---

### Task 3: Shared API Client

**Files:**
- Modify: `src/shared/api/types.ts`
- Modify: `src/shared/api/client.ts`
- Modify: `src/shared/api/client.test.ts`

**Interfaces:**
- Consumes: backend `GET /api/python/run-history`
- Produces:
  - `PythonRunRequest.lesson_id?: string`
  - `fetchRunHistory(lessonId: string, limit?: number): Promise<RunHistoryResponse>`

- [ ] **Step 1: Write failing frontend API tests**

```typescript
import { fetchRunHistory, runPythonCode } from "./client";

it("sends lesson id when running Python code", async () => {
  const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(JSON.stringify({ status: "ok", stdout: "hi\n", stderr: "", error: null }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );

  await runPythonCode({ source: "print('hi')", lesson_id: "001-getting-started" });

  expect(fetchSpy).toHaveBeenCalledWith("http://127.0.0.1:8765/api/python/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source: "print('hi')", lesson_id: "001-getting-started" }),
  });
});

it("fetches run history for a lesson", async () => {
  const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(JSON.stringify({ items: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );

  const result = await fetchRunHistory("count-motif", 5);

  expect(fetchSpy).toHaveBeenCalledWith(
    "http://127.0.0.1:8765/api/python/run-history?lesson_id=count-motif&limit=5",
  );
  expect(result.items).toEqual([]);
});
```

- [ ] **Step 2: Run client tests to verify red**

Run:

```powershell
npm.cmd run test:frontend -- src/shared/api/client.test.ts --run
```

Expected: FAIL because `fetchRunHistory` and `lesson_id` typing are missing.

- [ ] **Step 3: Implement shared API**

Add to `types.ts`:

```typescript
export interface PythonRunRequest {
  source: string;
  stdin?: string;
  timeout_seconds?: number;
  lesson_id?: string;
}

export interface RunHistoryItem {
  id: number;
  lesson_id: string | null;
  status: "ok" | "error" | "timeout" | "empty";
  source: string;
  stdout: string;
  stderr: string;
  error_type: string | null;
  error_message: string | null;
  created_at: string;
}

export interface RunHistoryResponse {
  items: RunHistoryItem[];
}
```

Add to `client.ts` imports and exports:

```typescript
import type { RunHistoryResponse } from "./types";

export async function fetchRunHistory(
  lessonId: string,
  limit = 5,
): Promise<RunHistoryResponse> {
  const params = new URLSearchParams({ lesson_id: lessonId, limit: String(limit) });
  const response = await fetch(`${API_BASE_URL}/api/python/run-history?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`运行历史请求失败，状态码 ${response.status}`);
  }

  return response.json() as Promise<RunHistoryResponse>;
}
```

- [ ] **Step 4: Run client tests to verify green**

Run:

```powershell
npm.cmd run test:frontend -- src/shared/api/client.test.ts --run
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/shared/api/types.ts src/shared/api/client.ts src/shared/api/client.test.ts
git commit -m "Add run history API client"
```

---

### Task 4: Workbench Run History UI

**Files:**
- Modify: `src/features/workbench/Workbench.tsx`
- Modify: `src/features/workbench/Workbench.css`
- Modify: `src/app/App.test.tsx`

**Interfaces:**
- Consumes: `fetchRunHistory(editorFileId, 5)`, `RunHistoryItem`
- Produces: output panel history UI with empty, error, list, and click-to-load states

- [ ] **Step 1: Write failing workbench tests**

Add mock run history support to `mockBackend`:

```typescript
interface MockRunHistoryItem {
  id: number;
  lesson_id: string;
  status: "ok" | "error" | "timeout" | "empty";
  source: string;
  stdout: string;
  stderr: string;
  error_type: string | null;
  error_message: string | null;
  created_at: string;
}
```

Add tests:

```typescript
it("loads and shows run history for the current editor file", async () => {
  mockBackend({
    runHistoryItems: [
      {
        id: 1,
        lesson_id: "001-getting-started",
        status: "ok",
        source: "print('saved')",
        stdout: "saved\n",
        stderr: "",
        error_type: null,
        error_message: null,
        created_at: "2026-07-09 08:00:00",
      },
    ],
  });

  render(<App />);

  expect(await screen.findByText("最近运行")).toBeInTheDocument();
  expect(await screen.findByText("saved")).toBeInTheDocument();
});

it("refreshes run history after running code", async () => {
  const fetchSpy = mockBackend({ runHistoryItems: [] });
  render(<App />);

  await userEvent.click(await screen.findByRole("button", { name: "运行" }));

  await waitFor(() => {
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:8765/api/python/run-history?lesson_id=001-getting-started&limit=5",
    );
  });
});

it("loads a run history source into the editor without running it", async () => {
  mockBackend({
    runHistoryItems: [
      {
        id: 2,
        lesson_id: "001-getting-started",
        status: "error",
        source: "print('from history')",
        stdout: "",
        stderr: "",
        error_type: "RuntimeError",
        error_message: "bad",
        created_at: "2026-07-09 08:01:00",
      },
    ],
  });
  render(<App />);

  await userEvent.click(await screen.findByRole("button", { name: /载回.*from history/ }));

  expect(screen.getByDisplayValue("print('from history')")).toBeInTheDocument();
  expect(screen.getByText("等待运行。")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run workbench tests to verify red**

Run:

```powershell
npm.cmd run test:frontend -- src/app/App.test.tsx --run
```

Expected: FAIL because run history UI is missing.

- [ ] **Step 3: Implement workbench behavior**

In `Workbench.tsx`:

```typescript
const [runHistory, setRunHistory] = useState<RunHistoryItem[]>([]);
const [runHistoryError, setRunHistoryError] = useState<string | null>(null);
const [runHistoryLoading, setRunHistoryLoading] = useState(false);
```

Add loader:

```typescript
const loadRunHistory = useCallback(async (fileId: string) => {
  setRunHistoryLoading(true);
  setRunHistoryError(null);
  try {
    const response = await fetchRunHistory(fileId, 5);
    setRunHistory(response.items);
  } catch {
    setRunHistoryError("运行历史暂时无法读取。");
  } finally {
    setRunHistoryLoading(false);
  }
}, []);
```

Call it on `editorFileId` changes:

```typescript
useEffect(() => {
  void loadRunHistory(editorFileId);
}, [editorFileId, loadRunHistory]);
```

Send `lesson_id` on run and refresh:

```typescript
const result = await runPythonCode({ source, lesson_id: editorFileId });
await loadRunHistory(editorFileId);
```

Render below output:

```tsx
<section className="run-history" aria-label="最近运行">
  <div className="run-history-header">
    <h3>最近运行</h3>
    {runHistoryLoading ? <span>读取中</span> : null}
  </div>
  {runHistoryError ? <p className="run-history-message">{runHistoryError}</p> : null}
  {!runHistoryError && runHistory.length === 0 ? (
    <p className="run-history-message">还没有运行记录。</p>
  ) : null}
  {runHistory.length > 0 ? (
    <div className="run-history-list">
      {runHistory.map((item) => (
        <button
          className="run-history-item"
          key={item.id}
          type="button"
          onClick={() => restoreRunHistoryItem(item)}
          aria-label={`载回 ${summarizeRunHistoryItem(item)}`}
        >
          <span className="run-history-status">{formatRunHistoryStatus(item.status)}</span>
          <span className="run-history-summary">{summarizeRunHistoryItem(item)}</span>
          <span className="run-history-time">{formatRunHistoryTime(item.created_at)}</span>
        </button>
      ))}
    </div>
  ) : null}
</section>
```

- [ ] **Step 4: Run workbench tests to verify green**

Run:

```powershell
npm.cmd run test:frontend -- src/app/App.test.tsx --run
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/features/workbench/Workbench.tsx src/features/workbench/Workbench.css src/app/App.test.tsx
git commit -m "Show run history in workbench"
```

---

### Task 5: Full Verification and Push

**Files:**
- Read: all changed files and git diff

**Interfaces:**
- Consumes: Tasks 1-4 commits
- Produces: verified branch ready to merge or PR

- [ ] **Step 1: Run frontend verification**

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
```

Expected: all commands exit 0.

- [ ] **Step 2: Run backend verification**

```powershell
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$env:TEMP="D:\py-learning\.codex-logs\tmp-$stamp"
$env:TMP=$env:TEMP
New-Item -ItemType Directory -Force $env:TEMP | Out-Null
cd backend
python -m pytest -v --basetemp="D:\py-learning\.codex-logs\pytest-tmp-$stamp" -o cache_dir="D:\py-learning\.codex-logs\pytest-cache-$stamp"
```

Expected: all backend tests pass, with only the known Starlette/httpx deprecation warning if it appears.

- [ ] **Step 3: Run whitespace and status checks**

```powershell
git diff --check
git status --short --branch
```

Expected: no whitespace errors; branch shows only intended committed changes or is clean.

- [ ] **Step 4: Merge and push if all checks pass**

```powershell
git checkout main
git pull --ff-only
git merge --ff-only feature/run-history-mvp
git push origin main
```

Expected: fast-forward merge and successful push to `origin/main`.
