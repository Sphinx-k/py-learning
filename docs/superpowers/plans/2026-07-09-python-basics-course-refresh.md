# Python Basics Course Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace `python-basics` with a polished 11-lesson course path aligned to the source PDF structure.

**Architecture:** This is a content-only refresh. The backend already reads `content/courses/<course_id>/course.json` plus lesson markdown files and exposes them through the existing course APIs.

**Tech Stack:** Markdown content, JSON course metadata, FastAPI backend tests, React/Vite frontend verification.

## Global Constraints

- Markdown body text defaults to Chinese.
- Do not change Tauri.
- Do not restructure the three-column workbench.
- Do not change existing API contract semantics.
- Use PDF structure for sequencing, not copied prose or exercises.
- Keep visual/readability intent in the lesson text: short sections, compact paragraphs, clear headings, purposeful code blocks.

---

### Task 1: Refresh Course Content

**Files:**
- Modify: `content/courses/python-basics/course.json`
- Modify: `content/courses/python-basics/lessons/001-getting-started.md`
- Modify: `content/courses/python-basics/lessons/002-variables.md`
- Modify: `content/courses/python-basics/lessons/003-lists.md`
- Modify: `content/courses/python-basics/lessons/004-working-with-lists.md`
- Modify: `content/courses/python-basics/lessons/005-if-statements.md`
- Modify: `content/courses/python-basics/lessons/006-dictionaries.md`
- Modify: `content/courses/python-basics/lessons/007-input-and-while.md`
- Modify: `content/courses/python-basics/lessons/008-functions.md`
- Modify: `content/courses/python-basics/lessons/009-classes.md`
- Modify: `content/courses/python-basics/lessons/010-files-and-exceptions.md`
- Create: `content/courses/python-basics/lessons/011-testing-code.md`

**Interfaces:**
- Consumes: existing content repository schema with `id`, `order`, `label`, `title`, `summary`, `progress_label`, and `lessons`.
- Produces: 11 lesson entries with `examples` and `tasks` accepted by `LessonDetailResponse`.

- [ ] Replace the course JSON with 11 lessons.
- [ ] Replace existing lesson markdown with readable studio-style content.
- [ ] Add the testing lesson markdown.
- [ ] Keep `001-getting-started` and the first task id `change-greeting` so existing progress/check flows remain familiar.

### Task 2: Update Exact Content Tests

**Files:**
- Modify: `backend/tests/test_courses_api.py`
- Modify: `backend/tests/test_exercise_check_api.py`
- Modify: `backend/tests/test_exercise_check_progress_link.py`

**Interfaces:**
- Consumes: refreshed first lesson metadata and first task.
- Produces: tests that continue verifying the course API returns metadata, markdown, examples, tasks, and exercise-check behavior.

- [ ] Update first lesson title, meta, summary, example id/title/source, and first task prompt/check text.
- [ ] Update passing and failing exercise-check source snippets only where exact strings changed.
- [ ] Keep the assertions focused on content shape and first-task behavior.

### Task 3: Verify

**Files:**
- No production files.

**Interfaces:**
- Consumes: refreshed content and tests.
- Produces: passing verification commands or a clear failure report.

- [ ] Run `npm.cmd run typecheck`.
- [ ] Run `npm.cmd run test:frontend -- --run`.
- [ ] Run `npm.cmd run build:web`.
- [ ] Run `cd backend; python -m pytest -v`.
