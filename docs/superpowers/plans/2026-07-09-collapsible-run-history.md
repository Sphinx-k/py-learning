# Collapsible Run History Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 Workbench 的“最近运行”常态收起，需要查看时再展开。

**Architecture:** 保持现有 run history 数据流不变，只在 Workbench 前端增加展开状态和折叠样式。测试集中在 `src/app/App.test.tsx`，实现集中在 `src/features/workbench/Workbench.tsx` 和 `Workbench.css`。

**Tech Stack:** React, TypeScript, Vitest, Testing Library, CSS.

## Global Constraints

- 不触碰 `src-tauri/`。
- 不修改 backend/API contract。
- 不新增依赖。
- 不重构三栏 workbench。
- 保持温暖、克制、editorial 的 personal studio 风格。

---

### Task 1: Workbench Collapsible Run History

**Files:**
- Modify: `src/app/App.test.tsx`
- Modify: `src/features/workbench/Workbench.tsx`
- Modify: `src/features/workbench/Workbench.css`

**Interfaces:**
- Consumes: existing `runHistory`, `loadRunHistory`, `restoreRunHistoryItem`.
- Produces: `isRunHistoryOpen` UI state controlled by the “最近运行” button.

- [ ] **Step 1: Write failing tests**

Update App tests so initial history content is hidden, clicking the toggle shows it, and clicking again hides it. Keep the existing refresh-after-run assertion, but assert the history panel does not open automatically.

- [ ] **Step 2: Run test to verify red**

Run: `npm.cmd run test:frontend -- src/app/App.test.tsx --run`

Expected: FAIL because history content is currently visible by default and no toggle state exists.

- [ ] **Step 3: Implement minimal UI state and styles**

Add `isRunHistoryOpen`, render a compact toggle button, only render history content when open, and update CSS so the bottom console defaults to an output-first layout.

- [ ] **Step 4: Run test to verify green**

Run: `npm.cmd run test:frontend -- src/app/App.test.tsx --run`

Expected: PASS.

- [ ] **Step 5: Full frontend verification**

Run:

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
git diff --check
```

Expected: all commands exit 0.
