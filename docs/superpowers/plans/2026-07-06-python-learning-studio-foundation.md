# Python Learning Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 搭建 Python Learning Studio 第一版可运行工程骨架：Tauri + React/TypeScript frontend、本地 Python backend、三栏 workbench、syntax structure lens 和本地数据基础。

**Architecture:** 使用 Tauri 承载 Vite React frontend；开发态由 Tauri `beforeDevCommand` 同时启动 Vite 和 Python FastAPI backend。Backend 负责 AST parsing、health/API contracts、课程内容读取和 SQLite 基础；frontend 负责 warm editorial UI、workbench layout、API client 和 syntax structure lens 渲染。

**Tech Stack:** Tauri 2、Vite、React、TypeScript、Vitest、FastAPI、Pydantic、pytest、SQLite、Python AST。

## Global Constraints

- Markdown 正文默认使用中文；专业名词、技术栈名称、API 名称、命令、文件路径、schema 字段名和代码标识符可以保留英文。
- 文件名和目录名使用英文。
- 目标平台优先 Windows。
- Frontend 必须方便 Open Design + Codex CLI 后续迭代。
- MVP 只实现 syntax structure lens；scope/variables、execution flow、bioinformatics data flow 进入 backlog。
- 视觉风格遵守 warm cream `#F5F4EE`、warm charcoal `#1F1E1D`、coral orange `#D97757`。
- 不实现完整课程体系、AI tutor、production installer polish 或高级 bioinformatics workflow。

---

## 官方资料

- Tauri 官方 create project 文档：`https://v2.tauri.app/start/create-project/`
- Tauri 官方 sidecar 文档：`https://v2.tauri.app/develop/sidecar/`
- Vite 官方 guide：`https://vite.dev/guide/`
- FastAPI 官方 testing 文档：`https://fastapi.tiangolo.com/tutorial/testing/`

---

## File Structure

### Frontend 与 Tauri

- `package.json`：npm scripts、frontend/Tauri/dev/test dependencies。
- `index.html`：Vite root HTML。
- `tsconfig.json`、`tsconfig.node.json`：TypeScript 配置。
- `vite.config.ts`：React plugin、Vitest、忽略 `src-tauri` watch。
- `src/main.tsx`：React entry。
- `src/test/setup.ts`：Vitest DOM matcher setup。
- `src/app/App.tsx`：应用主布局。
- `src/app/App.test.tsx`：应用 smoke test。
- `src/styles/tokens.css`：视觉 token。
- `src/styles/global.css`：全局样式。
- `src/features/workbench/Workbench.tsx`：三栏 workbench。
- `src/features/workbench/Workbench.css`：workbench layout。
- `src/features/visualization/SyntaxStructurePanel.tsx`：syntax lens UI。
- `src/features/visualization/SyntaxStructurePanel.test.tsx`：syntax lens component tests。
- `src/shared/api/client.ts`：backend API client。
- `src/shared/api/types.ts`：frontend API types。
- `src-tauri/tauri.conf.json`：Tauri config。
- `src-tauri/Cargo.toml`：Rust/Tauri dependencies。
- `src-tauri/build.rs`：Tauri build hook。
- `src-tauri/src/main.rs`：Tauri entry。
- `src-tauri/src/lib.rs`：Tauri builder。

### Backend

- `backend/pyproject.toml`：Python project metadata、dependencies、pytest config。
- `backend/app/__init__.py`：backend package marker。
- `backend/app/main.py`：FastAPI app。
- `backend/app/api/__init__.py`：API package marker。
- `backend/app/api/visualizations.py`：visualization API routes。
- `backend/app/schemas/__init__.py`：schema exports。
- `backend/app/schemas/visualization.py`：syntax lens payload models。
- `backend/app/services/__init__.py`：services package marker。
- `backend/app/services/syntax_parser.py`：AST parser。
- `backend/app/services/content_repository.py`：Markdown/JSON content reader。
- `backend/app/services/database.py`：SQLite initialization。
- `backend/tests/test_health.py`：health endpoint test。
- `backend/tests/test_syntax_parser.py`：parser unit tests。
- `backend/tests/test_visualization_api.py`：API contract tests。
- `backend/tests/test_content_and_database.py`：content/SQLite foundation tests。

### Content 与 Docs

- `content/courses/python-basics/course.json`：示例课程 metadata。
- `content/courses/python-basics/lessons/001-getting-started.md`：示例 lesson。
- `docs/contracts/api.md`：本地 API contract。
- `docs/development.md`：开发 workflow。

---

### Task 1: Frontend 与 Tauri Skeleton

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `src/main.tsx`
- Create: `src/test/setup.ts`
- Create: `src/app/App.tsx`
- Create: `src/app/App.test.tsx`
- Create: `src/styles/tokens.css`
- Create: `src/styles/global.css`
- Create: `src-tauri/tauri.conf.json`
- Create: `src-tauri/Cargo.toml`
- Create: `src-tauri/build.rs`
- Create: `src-tauri/src/main.rs`
- Create: `src-tauri/src/lib.rs`

**Interfaces:**
- Consumes: 当前 repository root。
- Produces: `npm run typecheck`、`npm run test:frontend -- --run`、`npm run build:web` 可运行；`npm run dev` 作为后续 Tauri dev entry。

- [ ] **Step 1: 写 frontend smoke test**

Create `src/app/App.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders the studio shell title", () => {
    render(<App />);
    expect(screen.getByText("Python Learning Studio")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: 写 frontend/Tauri skeleton 文件**

Create `package.json`:

```json
{
  "name": "python-learning-studio",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tauri dev",
    "dev:web": "vite --host 127.0.0.1",
    "dev:backend": "cd backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8765 --reload",
    "dev:services": "concurrently -k -n backend,frontend \"npm:dev:backend\" \"npm:dev:web\"",
    "build:web": "tsc && vite build",
    "test:frontend": "vitest",
    "typecheck": "tsc --noEmit",
    "tauri": "tauri"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.0.0",
    "@testing-library/jest-dom": "^6.6.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/user-event": "^14.5.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^5.0.0",
    "concurrently": "^9.0.0",
    "jsdom": "^25.0.0",
    "typescript": "^5.6.0",
    "vite": "^7.0.0",
    "vitest": "^2.1.0"
  }
}
```

Create `index.html`:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Python Learning Studio</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Create `tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

Create `vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**", "**/backend/**"]
    }
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true
  }
});
```

Create `src/test/setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

Create `src/main.tsx`:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app/App";
import "./styles/tokens.css";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

Create `src/app/App.tsx`:

```tsx
export function App() {
  return (
    <main className="app-shell">
      <header className="app-topbar">
        <div>
          <p className="eyebrow">Personal Python Studio</p>
          <h1>Python Learning Studio</h1>
        </div>
      </header>
      <section className="app-placeholder">
        <p>第一版 workbench 会在下一批任务中接入。</p>
      </section>
    </main>
  );
}
```

Create `src/styles/tokens.css`:

```css
:root {
  --color-paper: #F5F4EE;
  --color-paper-raised: #FBFAF6;
  --color-paper-muted: #ECE8DF;
  --color-charcoal: #1F1E1D;
  --color-charcoal-soft: #2B2926;
  --color-coral: #D97757;
  --color-border: #D9D2C7;
  --color-text: #1F1E1D;
  --color-muted: #756E64;
  --font-title: Georgia, "Times New Roman", serif;
  --font-ui: "Segoe UI", system-ui, sans-serif;
  --font-code: "Cascadia Code", Consolas, monospace;
  --radius-sm: 4px;
  --radius-md: 8px;
  --shadow-subtle: 0 8px 22px rgba(31, 30, 29, 0.08);
}
```

Create `src/styles/global.css`:

```css
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 1024px;
  min-height: 100vh;
  color: var(--color-text);
  background: var(--color-paper);
  font-family: var(--font-ui);
}

button,
textarea {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
  background: var(--color-paper);
}

.app-topbar {
  height: 76px;
  display: flex;
  align-items: center;
  padding: 0 28px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-paper-raised);
}

.app-topbar h1 {
  margin: 2px 0 0;
  font-family: var(--font-title);
  font-size: 26px;
  font-weight: 600;
}

.eyebrow {
  margin: 0;
  color: var(--color-coral);
  font-size: 12px;
  letter-spacing: 0;
}

.app-placeholder {
  padding: 28px;
  color: var(--color-muted);
}
```

Create `src-tauri/tauri.conf.json`:

```json
{
  "$schema": "../node_modules/@tauri-apps/cli/config.schema.json",
  "productName": "Python Learning Studio",
  "version": "0.1.0",
  "identifier": "studio.python-learning.personal",
  "build": {
    "beforeDevCommand": "npm run dev:services",
    "devUrl": "http://localhost:5173",
    "beforeBuildCommand": "npm run build:web",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "title": "Python Learning Studio",
        "width": 1280,
        "height": 820,
        "minWidth": 1024,
        "minHeight": 700
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": "all"
  }
}
```

Create `src-tauri/Cargo.toml`:

```toml
[package]
name = "python-learning-studio"
version = "0.1.0"
description = "Personal Python learning studio"
authors = ["Python Learning Studio"]
edition = "2021"

[lib]
name = "python_learning_studio_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
```

Create `src-tauri/build.rs`:

```rust
fn main() {
    tauri_build::build()
}
```

Create `src-tauri/src/main.rs`:

```rust
fn main() {
    python_learning_studio_lib::run()
}
```

Create `src-tauri/src/lib.rs`:

```rust
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Python Learning Studio");
}
```

- [ ] **Step 3: 安装依赖并验证 frontend skeleton**

Run:

```powershell
npm install
npm run typecheck
npm run test:frontend -- --run
npm run build:web
```

Expected:

```text
typecheck exits 0
App test passes
Vite build exits 0
```

- [ ] **Step 4: Commit**

```powershell
git add package.json package-lock.json index.html tsconfig.json tsconfig.node.json vite.config.ts src src-tauri
git commit -m "feat: scaffold tauri react frontend"
```

---

### Task 2: Python Backend Skeleton

**Files:**
- Create: `backend/pyproject.toml`
- Create: `backend/app/__init__.py`
- Create: `backend/app/main.py`
- Create: `backend/tests/test_health.py`

**Interfaces:**
- Consumes: `python -m pytest` from `backend` directory。
- Produces: `GET /health -> {"status": "ok", "service": "python-learning-studio-backend"}`。

- [ ] **Step 1: 写 failing health test**

Create `backend/tests/test_health.py`:

```python
from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint_returns_ok():
    client = TestClient(app)

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "python-learning-studio-backend",
    }
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
cd backend
python -m pytest tests/test_health.py -v
```

Expected:

```text
FAIL with ModuleNotFoundError: No module named 'app'
```

- [ ] **Step 3: 写 minimal backend**

Create `backend/pyproject.toml`:

```toml
[project]
name = "python-learning-studio-backend"
version = "0.1.0"
description = "Local backend for Python Learning Studio"
requires-python = ">=3.11"
dependencies = [
  "fastapi>=0.115,<1.0",
  "uvicorn[standard]>=0.30,<1.0",
  "pydantic>=2.7,<3.0"
]

[project.optional-dependencies]
dev = [
  "pytest>=8,<9",
  "httpx>=0.27,<1.0",
  "ruff>=0.6,<1.0"
]

[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["tests"]
```

Create `backend/app/__init__.py`:

```python
"""Python Learning Studio backend package."""
```

Create `backend/app/main.py`:

```python
from fastapi import FastAPI

app = FastAPI(title="Python Learning Studio Backend")


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "python-learning-studio-backend",
    }
```

- [ ] **Step 4: Install backend dev dependencies and verify pass**

Run:

```powershell
cd backend
python -m pip install -e ".[dev]"
python -m pytest tests/test_health.py -v
```

Expected:

```text
1 passed
```

- [ ] **Step 5: Commit**

```powershell
git add backend
git commit -m "feat: add python backend skeleton"
```

---

### Task 3: Syntax Structure Parser

**Files:**
- Create: `backend/app/schemas/__init__.py`
- Create: `backend/app/schemas/visualization.py`
- Create: `backend/app/services/__init__.py`
- Create: `backend/app/services/syntax_parser.py`
- Create: `backend/tests/test_syntax_parser.py`

**Interfaces:**
- Consumes: `parse_syntax_structure(source: str) -> SyntaxTreeResponse`
- Produces: stable JSON-compatible tree with `lens="syntax-structure"`、`root`、`errors`。

- [ ] **Step 1: 写 parser tests**

Create `backend/tests/test_syntax_parser.py`:

```python
from app.services.syntax_parser import parse_syntax_structure


def test_parse_function_structure():
    source = """
def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
""".strip()

    result = parse_syntax_structure(source)

    assert result.lens == "syntax-structure"
    assert result.errors == []
    assert result.root.kind == "Module"
    function = result.root.children[0]
    assert function.kind == "FunctionDef"
    assert function.label == "function gc_content"
    assert [child.kind for child in function.children] == [
        "arguments",
        "Assign",
        "Return",
    ]


def test_parse_syntax_error_returns_error_payload():
    result = parse_syntax_structure("def broken(:")

    assert result.lens == "syntax-structure"
    assert result.root.kind == "Module"
    assert len(result.errors) == 1
    assert result.errors[0].message.startswith("invalid syntax")
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```powershell
cd backend
python -m pytest tests/test_syntax_parser.py -v
```

Expected:

```text
FAIL with ModuleNotFoundError: No module named 'app.services'
```

- [ ] **Step 3: 写 schemas 和 parser**

Create `backend/app/schemas/__init__.py`:

```python
from app.schemas.visualization import (
    ParseError,
    SourceSpan,
    SyntaxNode,
    SyntaxTreeRequest,
    SyntaxTreeResponse,
)

__all__ = [
    "ParseError",
    "SourceSpan",
    "SyntaxNode",
    "SyntaxTreeRequest",
    "SyntaxTreeResponse",
]
```

Create `backend/app/schemas/visualization.py`:

```python
from typing import Literal

from pydantic import BaseModel, Field


class SourceSpan(BaseModel):
    start_line: int = Field(ge=1)
    start_col: int = Field(ge=0)
    end_line: int = Field(ge=1)
    end_col: int = Field(ge=0)


class SyntaxNode(BaseModel):
    id: str
    kind: str
    label: str
    detail: str | None = None
    span: SourceSpan | None = None
    children: list["SyntaxNode"] = Field(default_factory=list)


class ParseError(BaseModel):
    message: str
    line: int | None = None
    offset: int | None = None


class SyntaxTreeRequest(BaseModel):
    source: str


class SyntaxTreeResponse(BaseModel):
    lens: Literal["syntax-structure"] = "syntax-structure"
    root: SyntaxNode
    errors: list[ParseError] = Field(default_factory=list)
```

Create `backend/app/services/__init__.py`:

```python
"""Backend service modules."""
```

Create `backend/app/services/syntax_parser.py`:

```python
import ast

from app.schemas.visualization import (
    ParseError,
    SourceSpan,
    SyntaxNode,
    SyntaxTreeResponse,
)


FRIENDLY_LABELS = {
    "Module": "module",
    "FunctionDef": "function",
    "AsyncFunctionDef": "async function",
    "arguments": "arguments",
    "arg": "argument",
    "Assign": "assignment",
    "AnnAssign": "annotated assignment",
    "Return": "return",
    "For": "for loop",
    "While": "while loop",
    "If": "if statement",
    "Call": "function call",
    "Import": "import",
    "ImportFrom": "import from",
    "Expr": "expression",
    "Name": "name",
    "Constant": "constant",
}


def parse_syntax_structure(source: str) -> SyntaxTreeResponse:
    try:
        module = ast.parse(source)
    except SyntaxError as exc:
        return SyntaxTreeResponse(
            root=SyntaxNode(id="module", kind="Module", label="module"),
            errors=[
                ParseError(
                    message=exc.msg,
                    line=exc.lineno,
                    offset=exc.offset,
                )
            ],
        )

    return SyntaxTreeResponse(root=_node_to_syntax_node(module, "module"))


def _node_to_syntax_node(node: ast.AST, node_id: str) -> SyntaxNode:
    kind = type(node).__name__
    children: list[SyntaxNode] = []

    for index, child in enumerate(ast.iter_child_nodes(node)):
        if _should_include(child):
            children.append(_node_to_syntax_node(child, f"{node_id}.{index}"))

    return SyntaxNode(
        id=node_id,
        kind=kind,
        label=_label_for(node),
        detail=_detail_for(node),
        span=_span_for(node),
        children=children,
    )


def _should_include(node: ast.AST) -> bool:
    return isinstance(
        node,
        (
            ast.Module,
            ast.FunctionDef,
            ast.AsyncFunctionDef,
            ast.arguments,
            ast.arg,
            ast.Assign,
            ast.AnnAssign,
            ast.Return,
            ast.For,
            ast.While,
            ast.If,
            ast.Call,
            ast.Import,
            ast.ImportFrom,
            ast.Expr,
        ),
    )


def _label_for(node: ast.AST) -> str:
    kind = type(node).__name__
    base = FRIENDLY_LABELS.get(kind, kind)

    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
        return f"{base} {node.name}"
    if isinstance(node, ast.arg):
        return f"argument {node.arg}"
    if isinstance(node, ast.Import):
        names = ", ".join(alias.name for alias in node.names)
        return f"import {names}"
    if isinstance(node, ast.ImportFrom):
        names = ", ".join(alias.name for alias in node.names)
        module = node.module or ""
        return f"from {module} import {names}"
    return base


def _detail_for(node: ast.AST) -> str | None:
    if isinstance(node, ast.Assign):
        return " = ".join(ast.unparse(target) for target in node.targets)
    if isinstance(node, ast.AnnAssign):
        return ast.unparse(node.target)
    if isinstance(node, ast.Return) and node.value is not None:
        return ast.unparse(node.value)
    if isinstance(node, ast.Call):
        return ast.unparse(node.func)
    if isinstance(node, ast.Expr):
        return ast.unparse(node.value)
    return None


def _span_for(node: ast.AST) -> SourceSpan | None:
    if not hasattr(node, "lineno"):
        return None

    return SourceSpan(
        start_line=getattr(node, "lineno"),
        start_col=getattr(node, "col_offset", 0),
        end_line=getattr(node, "end_lineno", getattr(node, "lineno")),
        end_col=getattr(node, "end_col_offset", getattr(node, "col_offset", 0)),
    )
```

- [ ] **Step 4: Run parser tests**

Run:

```powershell
cd backend
python -m pytest tests/test_syntax_parser.py -v
```

Expected:

```text
2 passed
```

- [ ] **Step 5: Commit**

```powershell
git add backend/app/schemas backend/app/services backend/tests/test_syntax_parser.py
git commit -m "feat: parse python syntax structure"
```

---

### Task 4: Visualization API Contract

**Files:**
- Create: `backend/app/api/__init__.py`
- Create: `backend/app/api/visualizations.py`
- Modify: `backend/app/main.py`
- Create: `backend/tests/test_visualization_api.py`
- Create: `docs/contracts/api.md`

**Interfaces:**
- Consumes: `parse_syntax_structure(source: str)`.
- Produces: `POST /api/visualizations/syntax-structure` accepting `{"source": "..."}`。

- [ ] **Step 1: 写 API contract test**

Create `backend/tests/test_visualization_api.py`:

```python
from fastapi.testclient import TestClient

from app.main import app


def test_syntax_structure_endpoint_returns_tree():
    client = TestClient(app)

    response = client.post(
        "/api/visualizations/syntax-structure",
        json={"source": "def hello(name):\n    return name"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["lens"] == "syntax-structure"
    assert body["root"]["kind"] == "Module"
    assert body["root"]["children"][0]["label"] == "function hello"
    assert body["errors"] == []
```

- [ ] **Step 2: Run test to verify failure**

Run:

```powershell
cd backend
python -m pytest tests/test_visualization_api.py -v
```

Expected:

```text
FAIL with status_code == 404
```

- [ ] **Step 3: 写 API route**

Create `backend/app/api/__init__.py`:

```python
"""API route modules."""
```

Create `backend/app/api/visualizations.py`:

```python
from fastapi import APIRouter

from app.schemas.visualization import SyntaxTreeRequest, SyntaxTreeResponse
from app.services.syntax_parser import parse_syntax_structure

router = APIRouter(prefix="/api/visualizations", tags=["visualizations"])


@router.post("/syntax-structure", response_model=SyntaxTreeResponse)
def syntax_structure(request: SyntaxTreeRequest) -> SyntaxTreeResponse:
    return parse_syntax_structure(request.source)
```

Modify `backend/app/main.py`:

```python
from fastapi import FastAPI

from app.api.visualizations import router as visualizations_router

app = FastAPI(title="Python Learning Studio Backend")
app.include_router(visualizations_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "python-learning-studio-backend",
    }
```

Create `docs/contracts/api.md`:

````markdown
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
    "children": []
  },
  "errors": []
}
```
````

- [ ] **Step 4: Run API tests**

Run:

```powershell
cd backend
python -m pytest tests/test_health.py tests/test_syntax_parser.py tests/test_visualization_api.py -v
```

Expected:

```text
4 passed
```

- [ ] **Step 5: Commit**

```powershell
git add backend/app/api backend/app/main.py backend/tests/test_visualization_api.py docs/contracts/api.md
git commit -m "feat: expose syntax visualization api"
```

---

### Task 5: Content 与 SQLite Foundations

**Files:**
- Create: `content/courses/python-basics/course.json`
- Create: `content/courses/python-basics/lessons/001-getting-started.md`
- Create: `backend/app/services/content_repository.py`
- Create: `backend/app/services/database.py`
- Create: `backend/tests/test_content_and_database.py`

**Interfaces:**
- Consumes: `content/courses` directory。
- Produces: `load_course("python-basics") -> dict`；`initialize_database(path: Path) -> None`。

- [ ] **Step 1: 写 content/database tests**

Create `backend/tests/test_content_and_database.py`:

```python
import sqlite3
from pathlib import Path

from app.services.content_repository import load_course
from app.services.database import initialize_database


def test_load_course_metadata():
    course = load_course("python-basics")

    assert course["id"] == "python-basics"
    assert course["title"] == "Python 基础路径"
    assert course["lessons"][0]["id"] == "001-getting-started"


def test_initialize_database_creates_learning_tables(tmp_path: Path):
    db_path = tmp_path / "learning.sqlite3"

    initialize_database(db_path)

    with sqlite3.connect(db_path) as connection:
        tables = {
            row[0]
            for row in connection.execute(
                "select name from sqlite_master where type = 'table'"
            )
        }

    assert {"learning_progress", "code_run_history"} <= tables
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```powershell
cd backend
python -m pytest tests/test_content_and_database.py -v
```

Expected:

```text
FAIL with ModuleNotFoundError or FileNotFoundError
```

- [ ] **Step 3: 写 content files 和 services**

Create `content/courses/python-basics/course.json`:

```json
{
  "id": "python-basics",
  "title": "Python 基础路径",
  "description": "从表达式、变量和函数开始，逐步进入可视化代码理解。",
  "lessons": [
    {
      "id": "001-getting-started",
      "title": "第一段 Python 代码",
      "path": "lessons/001-getting-started.md"
    }
  ]
}
```

Create `content/courses/python-basics/lessons/001-getting-started.md`:

````markdown
# 第一段 Python 代码

这一课只作为项目骨架的示例内容。正式课程体系会在后续 spec 中继续设计。

```python
def hello(name):
    return f"Hello, {name}"
```
````

Create `backend/app/services/content_repository.py`:

```python
import json
from pathlib import Path
from typing import Any


PROJECT_ROOT = Path(__file__).resolve().parents[3]
CONTENT_ROOT = PROJECT_ROOT / "content" / "courses"


def load_course(course_id: str) -> dict[str, Any]:
    course_path = CONTENT_ROOT / course_id / "course.json"
    with course_path.open("r", encoding="utf-8") as file:
        return json.load(file)
```

Create `backend/app/services/database.py`:

```python
import sqlite3
from pathlib import Path


def initialize_database(db_path: Path) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(db_path) as connection:
        connection.execute(
            """
            create table if not exists learning_progress (
                id integer primary key autoincrement,
                course_id text not null,
                lesson_id text not null,
                status text not null,
                updated_at text not null default current_timestamp,
                unique(course_id, lesson_id)
            )
            """
        )
        connection.execute(
            """
            create table if not exists code_run_history (
                id integer primary key autoincrement,
                lesson_id text,
                source text not null,
                stdout text not null default '',
                stderr text not null default '',
                created_at text not null default current_timestamp
            )
            """
        )
```

- [ ] **Step 4: Run tests**

Run:

```powershell
cd backend
python -m pytest tests/test_content_and_database.py -v
```

Expected:

```text
2 passed
```

- [ ] **Step 5: Commit**

```powershell
git add content backend/app/services/content_repository.py backend/app/services/database.py backend/tests/test_content_and_database.py
git commit -m "feat: add content and learning data foundations"
```

---

### Task 6: Three-Column Workbench UI

**Files:**
- Modify: `src/app/App.tsx`
- Create: `src/features/workbench/Workbench.tsx`
- Create: `src/features/workbench/Workbench.css`
- Modify: `src/app/App.test.tsx`

**Interfaces:**
- Consumes: no backend yet。
- Produces: stable A layout：left course、center editor、right lens panel。

- [ ] **Step 1: 写 workbench render test**

Modify `src/app/App.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders the three-column workbench", () => {
    render(<App />);

    expect(screen.getByText("Python Learning Studio")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "课程导航" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "代码工作区" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "可视化镜头" })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```powershell
npm run test:frontend -- --run src/app/App.test.tsx
```

Expected:

```text
FAIL because 课程导航 / 代码工作区 / 可视化镜头 are not rendered
```

- [ ] **Step 3: 写 workbench components**

Modify `src/app/App.tsx`:

```tsx
import { Workbench } from "../features/workbench/Workbench";

export function App() {
  return (
    <main className="app-shell">
      <header className="app-topbar">
        <div>
          <p className="eyebrow">Personal Python Studio</p>
          <h1>Python Learning Studio</h1>
        </div>
      </header>
      <Workbench />
    </main>
  );
}
```

Create `src/features/workbench/Workbench.tsx`:

```tsx
import "./Workbench.css";

const starterCode = `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`;

export function Workbench() {
  return (
    <section className="workbench" aria-label="Python 学习工作台">
      <aside className="course-panel" aria-label="课程导航">
        <p className="panel-kicker">Course Path</p>
        <h2>Python 基础路径</h2>
        <button className="lesson-item active">第一段 Python 代码</button>
        <button className="lesson-item">函数与返回值</button>
        <button className="lesson-item">序列与循环</button>
      </aside>

      <section className="editor-panel" aria-label="代码工作区">
        <div className="editor-toolbar">
          <span>lesson.py</span>
          <button type="button">Run</button>
        </div>
        <textarea
          className="code-editor"
          aria-label="Python code editor"
          defaultValue={starterCode}
          spellCheck={false}
        />
        <div className="output-panel">
          <span>Output</span>
          <pre>等待运行...</pre>
        </div>
      </section>

      <aside className="lens-panel" aria-label="可视化镜头">
        <div className="lens-tabs">
          <button className="active" type="button">Syntax</button>
          <button type="button" disabled>Scope</button>
          <button type="button" disabled>Flow</button>
        </div>
        <div className="lens-empty">
          syntax structure lens 会在下一步接入 backend。
        </div>
      </aside>
    </section>
  );
}
```

Create `src/features/workbench/Workbench.css`:

```css
.workbench {
  height: calc(100vh - 76px);
  display: grid;
  grid-template-columns: 280px minmax(480px, 1fr) 340px;
  border-top: 1px solid rgba(255, 255, 255, 0.3);
}

.course-panel,
.editor-panel,
.lens-panel {
  min-height: 0;
}

.course-panel,
.lens-panel {
  padding: 18px;
  background: var(--color-paper-muted);
}

.course-panel {
  border-right: 1px solid var(--color-border);
}

.lens-panel {
  border-left: 1px solid var(--color-border);
}

.panel-kicker {
  margin: 0 0 8px;
  color: var(--color-coral);
  font-size: 12px;
}

.course-panel h2 {
  margin: 0 0 18px;
  font-family: var(--font-title);
  font-size: 22px;
}

.lesson-item {
  width: 100%;
  display: block;
  margin-bottom: 8px;
  padding: 10px 12px;
  color: var(--color-text);
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
}

.lesson-item.active {
  background: var(--color-paper-raised);
  border-color: var(--color-border);
  box-shadow: inset 3px 0 0 var(--color-coral);
}

.editor-panel {
  display: grid;
  grid-template-rows: 42px minmax(0, 1fr) 150px;
  background: var(--color-charcoal);
}

.editor-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px;
  color: #E8E2D8;
  border-bottom: 1px solid #3B3732;
  background: var(--color-charcoal-soft);
}

.editor-toolbar button,
.lens-tabs button {
  padding: 6px 10px;
  color: var(--color-paper);
  background: var(--color-coral);
  border: 0;
  border-radius: var(--radius-sm);
}

.code-editor {
  width: 100%;
  height: 100%;
  resize: none;
  padding: 18px;
  color: #E8E2D8;
  background: var(--color-charcoal);
  border: 0;
  outline: none;
  font-family: var(--font-code);
  font-size: 14px;
  line-height: 1.7;
}

.output-panel {
  padding: 12px 14px;
  color: #CFC7BA;
  background: #2B2926;
  border-top: 1px solid #3B3732;
}

.output-panel pre {
  margin: 8px 0 0;
  font-family: var(--font-code);
}

.lens-tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
}

.lens-tabs button:disabled {
  color: var(--color-muted);
  background: transparent;
  border: 1px solid var(--color-border);
}

.lens-empty {
  padding: 14px;
  color: var(--color-muted);
  background: var(--color-paper-raised);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-coral);
  border-radius: var(--radius-md);
}
```

- [ ] **Step 4: Run frontend tests**

Run:

```powershell
npm run test:frontend -- --run src/app/App.test.tsx
npm run typecheck
```

Expected:

```text
App test passes
typecheck exits 0
```

- [ ] **Step 5: Commit**

```powershell
git add src/app src/features/workbench
git commit -m "feat: add three column learning workbench"
```

---

### Task 7: Frontend Syntax Lens Integration

**Files:**
- Create: `src/shared/api/types.ts`
- Create: `src/shared/api/client.ts`
- Create: `src/features/visualization/SyntaxStructurePanel.tsx`
- Create: `src/features/visualization/SyntaxStructurePanel.test.tsx`
- Modify: `src/features/workbench/Workbench.tsx`

**Interfaces:**
- Consumes: `POST /api/visualizations/syntax-structure`
- Produces: UI can render syntax tree or parse errors。

- [ ] **Step 1: 写 component test**

Create `src/features/visualization/SyntaxStructurePanel.test.tsx`:

```tsx
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SyntaxStructurePanel } from "./SyntaxStructurePanel";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SyntaxStructurePanel", () => {
  it("renders syntax nodes returned by the backend", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          lens: "syntax-structure",
          root: {
            id: "module",
            kind: "Module",
            label: "module",
            detail: null,
            span: null,
            children: [
              {
                id: "module.0",
                kind: "FunctionDef",
                label: "function gc_content",
                detail: null,
                span: null,
                children: []
              }
            ]
          },
          errors: []
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<SyntaxStructurePanel source="def gc_content(seq):\n    return 0" />);

    await waitFor(() => {
      expect(screen.getByText("function gc_content")).toBeInTheDocument();
    });
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```powershell
npm run test:frontend -- --run src/features/visualization/SyntaxStructurePanel.test.tsx
```

Expected:

```text
FAIL because SyntaxStructurePanel does not exist
```

- [ ] **Step 3: 写 API types/client 和 panel**

Create `src/shared/api/types.ts`:

```ts
export interface SourceSpan {
  start_line: number;
  start_col: number;
  end_line: number;
  end_col: number;
}

export interface SyntaxNode {
  id: string;
  kind: string;
  label: string;
  detail: string | null;
  span: SourceSpan | null;
  children: SyntaxNode[];
}

export interface ParseError {
  message: string;
  line: number | null;
  offset: number | null;
}

export interface SyntaxTreeResponse {
  lens: "syntax-structure";
  root: SyntaxNode;
  errors: ParseError[];
}
```

Create `src/shared/api/client.ts`:

```ts
import type { SyntaxTreeResponse } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8765";

export async function fetchSyntaxStructure(source: string): Promise<SyntaxTreeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/visualizations/syntax-structure`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ source })
  });

  if (!response.ok) {
    throw new Error(`Syntax structure request failed with ${response.status}`);
  }

  return response.json() as Promise<SyntaxTreeResponse>;
}
```

Create `src/features/visualization/SyntaxStructurePanel.tsx`:

```tsx
import { useEffect, useState } from "react";
import { fetchSyntaxStructure } from "../../shared/api/client";
import type { SyntaxNode, SyntaxTreeResponse } from "../../shared/api/types";

interface SyntaxStructurePanelProps {
  source: string;
}

export function SyntaxStructurePanel({ source }: SyntaxStructurePanelProps) {
  const [tree, setTree] = useState<SyntaxTreeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchSyntaxStructure(source)
      .then((result) => {
        if (!cancelled) {
          setTree(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "无法读取 syntax structure");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [source]);

  if (error) {
    return <div className="lens-empty">Backend 暂不可用：{error}</div>;
  }

  if (!tree) {
    return <div className="lens-empty">正在解析 syntax structure...</div>;
  }

  if (tree.errors.length > 0) {
    return (
      <div className="lens-empty">
        <strong>Parse error</strong>
        <p>{tree.errors[0].message}</p>
      </div>
    );
  }

  return (
    <div className="syntax-tree">
      <SyntaxNodeView node={tree.root} depth={0} />
    </div>
  );
}

function SyntaxNodeView({ node, depth }: { node: SyntaxNode; depth: number }) {
  return (
    <div className="syntax-node" style={{ paddingLeft: depth * 12 }}>
      <span className="syntax-kind">{node.kind}</span>
      <span>{node.label}</span>
      {node.detail ? <code>{node.detail}</code> : null}
      {node.children.map((child) => (
        <SyntaxNodeView key={child.id} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}
```

Modify `src/features/workbench/Workbench.tsx`:

```tsx
import { useState } from "react";
import { SyntaxStructurePanel } from "../visualization/SyntaxStructurePanel";
import "./Workbench.css";

const starterCode = `def gc_content(seq):
    gc = seq.count("G") + seq.count("C")
    return gc / len(seq)
`;

export function Workbench() {
  const [source, setSource] = useState(starterCode);

  return (
    <section className="workbench" aria-label="Python 学习工作台">
      <aside className="course-panel" aria-label="课程导航">
        <p className="panel-kicker">Course Path</p>
        <h2>Python 基础路径</h2>
        <button className="lesson-item active">第一段 Python 代码</button>
        <button className="lesson-item">函数与返回值</button>
        <button className="lesson-item">序列与循环</button>
      </aside>

      <section className="editor-panel" aria-label="代码工作区">
        <div className="editor-toolbar">
          <span>lesson.py</span>
          <button type="button">Run</button>
        </div>
        <textarea
          className="code-editor"
          aria-label="Python code editor"
          value={source}
          onChange={(event) => setSource(event.target.value)}
          spellCheck={false}
        />
        <div className="output-panel">
          <span>Output</span>
          <pre>等待运行...</pre>
        </div>
      </section>

      <aside className="lens-panel" aria-label="可视化镜头">
        <div className="lens-tabs">
          <button className="active" type="button">Syntax</button>
          <button type="button" disabled>Scope</button>
          <button type="button" disabled>Flow</button>
        </div>
        <SyntaxStructurePanel source={source} />
      </aside>
    </section>
  );
}
```

Append to `src/features/workbench/Workbench.css`:

```css
.syntax-tree {
  padding: 12px;
  overflow: auto;
  color: var(--color-text);
  background: var(--color-paper-raised);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.syntax-node {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  gap: 8px;
  align-items: start;
  margin: 6px 0;
  font-size: 13px;
}

.syntax-kind {
  color: var(--color-coral);
  font-family: var(--font-code);
}

.syntax-node code {
  grid-column: 2;
  color: var(--color-muted);
  font-family: var(--font-code);
}
```

- [ ] **Step 4: Run frontend tests**

Run:

```powershell
npm run test:frontend -- --run src/features/visualization/SyntaxStructurePanel.test.tsx src/app/App.test.tsx
npm run typecheck
```

Expected:

```text
2 test files pass
typecheck exits 0
```

- [ ] **Step 5: Commit**

```powershell
git add src/shared src/features/visualization src/features/workbench src/app/App.test.tsx
git commit -m "feat: connect syntax lens to backend api"
```

---

### Task 8: Development Workflow Docs And Full Verification

**Files:**
- Create: `docs/development.md`
- Modify: `README.md`

**Interfaces:**
- Consumes: all previous tasks。
- Produces: one-command development workflow and verification checklist。

- [ ] **Step 1: 写 development docs**

Create `docs/development.md`:

````markdown
# Development Workflow

本文档记录 Python Learning Studio 第一阶段开发方式。

## 环境要求

- Windows
- Node.js 20.19+ 或 22.12+
- Python 3.11+
- Rust toolchain
- Tauri Windows prerequisites：Microsoft C++ Build Tools 与 Microsoft Edge WebView2

## 安装依赖

```powershell
npm install
cd backend
python -m pip install -e ".[dev]"
```

## 启动开发版桌面应用

```powershell
npm run dev
```

`npm run dev` 会调用 Tauri。Tauri 的 `beforeDevCommand` 会运行 `npm run dev:services`，同时启动：

- Vite frontend：`http://127.0.0.1:5173`
- Python backend：`http://127.0.0.1:8765`

## 验证命令

```powershell
npm run typecheck
npm run test:frontend -- --run
npm run build:web
cd backend
python -m pytest -v
```

## Packaging 说明

当前 milestone 优先建立开发态一体化。Production packaging 中的 Python backend sidecar 需要单独 spec，因为它涉及 PyInstaller、Tauri externalBin、Windows 路径和发布体积。
````

Modify `README.md` by adding under `## 文档入口`:

```markdown
- `docs/contracts/api.md`
- `docs/development.md`
```

- [ ] **Step 2: Run full verification**

Run:

```powershell
npm run typecheck
npm run test:frontend -- --run
npm run build:web
cd backend
python -m pytest -v
```

Expected:

```text
frontend typecheck exits 0
frontend tests pass
Vite build exits 0
backend pytest exits 0
```

- [ ] **Step 3: Commit**

```powershell
git add README.md docs/development.md
git commit -m "docs: add development workflow"
```

---

## Self-Review

### Spec Coverage

- Windows desktop foundation：Task 1 creates Tauri skeleton。
- React/TypeScript frontend：Task 1 creates Vite React TypeScript setup。
- Local Python backend：Task 2 creates FastAPI backend；Task 1 `beforeDevCommand` starts backend in dev。
- Three-column workbench：Task 6 implements left/course, center/editor, right/lens layout。
- Syntax structure lens：Task 3 parser、Task 4 API、Task 7 UI integration。
- Markdown/JSON content：Task 5 creates course JSON and Markdown lesson。
- SQLite learning data foundation：Task 5 creates learning tables。
- Local docs：Task 4 contracts、Task 8 development workflow。
- 文档语言规范：plan 正文中文为主，专业名词保留英文。

### Placeholder Scan

本计划不包含待补内容标记、模糊实现要求或未定义的函数名。Production sidecar packaging 被明确列为当前 milestone 之外，需要后续 spec，而不是本计划内的占位实现。

### Type Consistency

- Backend parser function：`parse_syntax_structure(source: str) -> SyntaxTreeResponse`。
- API endpoint：`POST /api/visualizations/syntax-structure`。
- Frontend client：`fetchSyntaxStructure(source: string): Promise<SyntaxTreeResponse>`。
- UI component：`SyntaxStructurePanel({ source }: { source: string })`。
