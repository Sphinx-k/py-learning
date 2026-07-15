# Lesson Markdown Lists Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在课程 drawer 中将连续无序 Markdown 列表渲染为语义化、易扫读的列表。

**Architecture:** 保持现有轻量 `renderMarkdown()`，为它增加列表缓冲与 flush 边界；不新增 Markdown dependency。通过现有 App 集成测试覆盖 API 返回的教程正文，再用 CSS 维持与正文一致的阅读节奏。

**Tech Stack:** React 19、TypeScript、Vitest、Testing Library、CSS。

## Global Constraints

- 不改 Tauri、课程 schema 或 API contract。
- 只支持顶层 `- ` 无序列表；不扩展为通用 Markdown 解析器。
- 先写失败测试，再写生产代码。

---

### Task 1: 为 drawer 教程正文建立列表回归测试

**Files:**
- Modify: `src/app/App.test.tsx`

**Interfaces:**
- Consumes: `mockBackend()` 返回的 `LessonDetailResponse.body_markdown`。
- Produces: 对教程详情中 `list` 与 `listitem` ARIA 语义的回归覆盖。

- [ ] **Step 1: 写失败测试**

将 `lessonDetailResponse.body_markdown` 追加以下块，并在 `loads lesson details inside the course drawer without replacing the editor` 中断言：

```ts
"\n\n要点：\n\n- 第一项\n- 第二项"

expect(within(detail).getByRole("list")).toBeInTheDocument();
expect(within(detail).getAllByRole("listitem")).toHaveLength(2);
```

- [ ] **Step 2: 验证测试失败**

运行：`npm.cmd run test:frontend -- --run src/app/App.test.tsx`

预期：测试因找不到 `list` role 失败。

- [ ] **Step 3: 实现最小列表解析**

在 `renderMarkdown()` 增加 `listItems: string[]` 和 `flushList()`；当 `trimmed.startsWith("- ")` 时 push 去掉前缀的项。标题、空行、代码围栏和普通段落前调用 `flushList()`，并在函数末尾调用它。`flushList()` 输出：

```tsx
<ul key={`list-${blockIndex++}`}>
  {listItems.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
</ul>
```

- [ ] **Step 4: 补齐阅读样式**

在 `src/features/workbench/Workbench.css` 加入 `.lesson-markdown ul` 和 `.lesson-markdown li`，使用与 `.lesson-detail-card p` 相同的 `13px`、`1.55` 行高；仅设置适度左缩进和垂直间距，保留现有色彩 token。

- [ ] **Step 5: 验证通过**

运行：`npm.cmd run test:frontend -- --run src/app/App.test.tsx`

预期：`App.test.tsx` 全部通过，新增断言证明列表语义存在。

### Task 2: 验证真实课程视觉与项目构建

**Files:**
- Modify: `src/features/workbench/Workbench.tsx`
- Modify: `src/features/workbench/Workbench.css`
- Modify: `src/app/App.test.tsx`

**Interfaces:**
- Consumes: `content/courses/python-basics/lessons/*.md` 的顶层 `- ` 列表。
- Produces: drawer 内每条课程列表项独立显示。

- [ ] **Step 1: 在本地客户端复查真实课程**

打开课程导航、进入“起步与运行代码”，确认“这段代码包含三个动作”和“在 lens 里观察”均显示为独立列表项，且代码块与相邻段落的顺序不变。

- [ ] **Step 2: 完整前端验证**

依次运行：

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
```

预期：三个命令均以 exit code 0 完成。
