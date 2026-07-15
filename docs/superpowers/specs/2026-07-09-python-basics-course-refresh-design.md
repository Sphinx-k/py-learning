# Python Basics Course Refresh Design

## Goal

Replace the current placeholder-like `python-basics` course content with an original, readable learning path based on the structure of *Python Crash Course, 3rd Edition* / 《Python 编程：从入门到实践（第3版）》 first part.

## Scope

- Modify only `content/courses/python-basics/course.json` and `content/courses/python-basics/lessons/*.md`.
- Update backend tests that assert exact course content for the first lesson.
- Do not change backend behavior, API contract semantics, Tauri configuration, package dependencies, or the three-column workbench.
- Use the PDF only for course structure and topic sequencing. Do not copy book prose or exercises.

## Course Structure

The refreshed path contains 11 lessons:

1. 起步与运行代码
2. 变量、字符串和数字
3. 列表基础
4. 遍历、切片、元组和格式
5. 条件判断
6. 字典与嵌套数据
7. 输入与 while 循环
8. 函数
9. 类
10. 文件与异常
11. 测试代码

## Content Style

Lesson text should match the product tone: warm, restrained, editorial, and personal-studio-like. Each lesson should use short sections, compact paragraphs, and purposeful code blocks rather than dense textbook-style exposition.

Every lesson should include:

- A brief opening that names the learning feeling or mental model.
- 2-4 short conceptual sections.
- A section that points the learner toward syntax/scope/flow lens observation.
- A short practice bridge that introduces the automated tasks.

## Exercises

Each lesson should include two original, automatically checkable tasks where possible. Tasks should be small enough for the current workbench and checked with `python_assertion`. Exercise themes should gradually move from general Python to small data-oriented examples such as sample names, sequence snippets, lab records, parsing lines, and testable helpers.

## Verification

Run:

```powershell
npm.cmd run typecheck
npm.cmd run test:frontend -- --run
npm.cmd run build:web
cd backend
python -m pytest -v
```
