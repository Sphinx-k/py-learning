# 课程正文列表渲染设计

## 目标

让课程 drawer 中连续的无序 Markdown 列表（`- `）显示为可扫读的语义化列表，同时保持现有标题、段落和代码块的呈现方式不变。

## 问题与证据

`renderMarkdown()` 目前只识别标题和代码围栏；其他非空行会被放入同一个段落并以空格连接。因此 `001-getting-started.md` 中的三条 `-` 项会呈现为一段连续文本。当前 11 节 Python 基础课程共有 26 处无序列表，均受影响。

## 方案

- 在 `renderMarkdown()` 中增加 `listItems` 缓冲区。
- 遇到连续的 `- ` 行时，先结束当前段落，将每项内容渲染为一个 `<li>`；列表结束时输出一个 `<ul>`。
- 标题、空行、代码围栏和普通文本都必须先结束待输出的列表，避免不同 block 被合并。
- 为 `.lesson-markdown ul` 与 `li` 增加与现有正文相同的紧凑字号、行高和暖灰标记样式。
- 在 `App.test.tsx` 的课程详情测试中使用包含两项列表的模拟 Markdown，并断言 drawer 中出现语义化 list 与两个 listitem。

## 边界与非目标

- 只支持顶层无序 `- ` 列表；不新增有序列表、嵌套列表、粗体/链接解析或第三方 Markdown 依赖。
- 不改变 `LessonDetailResponse`、API contract、课程 schema、Tauri 或三栏 workbench 布局。
- 课程 Markdown 无需为了规避渲染器而改写。

## 验收

1. 含连续 `- ` 行的教程详情中，每项独占一行并以列表结构输出。
2. 相邻正文、标题和代码块仍按原有 block 顺序显示。
3. 前端类型检查、前端测试与 web build 均通过。
