# Python Learning Studio Design

## Summary

Python Learning Studio is a personal Windows application for learning Python from zero foundation to advanced practice, with future bioinformatics specialization. The approved first phase is an application framework and workbench foundation, not a complete curriculum.

The application should feel like a professional, warm, editorial learning studio: clean enough for long coding sessions, visual enough to make code structure understandable, and personal enough to evolve with the user's learning path.

## Goals

- Build a Windows desktop application foundation for long-term Python learning.
- Support future Open Design plus Codex CLI frontend iteration.
- Keep Python code execution and code analysis in a local Python backend.
- Provide a VS Code-like three-column learning workbench.
- Make code structure visible through a right-side visualization lens panel.
- Implement the syntax structure lens first.
- Preserve deferred visualization ideas in local project documents.

## Non-Goals For First Milestone

- Do not build the full beginner-to-expert curriculum yet.
- Do not build all visualization lenses yet.
- Do not implement advanced bioinformatics workflows yet.
- Do not optimize for multiple users, accounts, cloud sync, or marketplace distribution.
- Do not turn the product into a broad IDE replacement.

## User

The primary user is the project owner: a bioinformatics student learning Python for long-term growth. The software should support a path from beginner fundamentals to expert-level practice and then to specialized areas such as bioinformatics data analysis.

Because this is a personal application, design decisions should prioritize the owner's learning flow and taste over generic product-market assumptions.

## Platform And Stack

Approved stack:

- Tauri for the Windows desktop shell
- React and TypeScript for the frontend
- Python for the local backend service
- Markdown and JSON for course/reference content
- SQLite for personal learning data

The desktop app should start the Python backend automatically. In development, the frontend and backend may still be run separately to support Open Design and Codex CLI workflows, but the user-facing application should feel like one integrated desktop program.

## Architecture

The system should be organized into these major parts:

- Desktop shell: owns packaging, app startup, local process orchestration, and Windows integration.
- Frontend app: owns routes, layout, theme, editor UI, visualization panels, and interaction.
- Python backend: owns code parsing, future code execution, course data access, and personal data APIs.
- Content files: Markdown/JSON learning content that can be edited by Codex and future tools.
- Personal database: SQLite storage for progress, attempts, run history, and long-term learning state.

The frontend should communicate with the backend through explicit local API contracts. Visualization payloads should be JSON-compatible so the UI can evolve independently from backend implementation details.

## Workbench Layout

The approved first layout is a three-column professional workbench:

- Left column: course path, chapters, exercises, and learning navigation
- Center column: code editor, run controls, output, and main coding flow
- Right column: switchable code visualization lens panel

The center editor should remain the visual anchor. The course column should guide without overwhelming. The visualization column should explain code structure without turning the app into a playful tutorial toy.

## Visualization Lens Model

The right panel should be designed as a lens container. A lens is a focused interpretation of the current code.

MVP lens:

- Syntax structure lens

Deferred lenses:

- Scope and variables lens
- Execution flow lens
- Bioinformatics data flow lens
- Additional future lenses

The first implementation should define a lens interface even if only one lens is active. That keeps the architecture ready for later expansion.

## Syntax Structure Lens

The syntax structure lens should parse the current Python editor content and expose a friendly outline of code structure.

It should identify concepts such as:

- Imports
- Function definitions
- Parameters
- Assignments
- Calls
- Expressions
- Loops
- Conditionals
- Return statements

Initial behavior should not require executing user code. It should rely on parsing and analysis only. This makes it safer and easier to implement as the first visualization capability.

## Data Model Direction

Learning content should be stored as Markdown and JSON so it remains readable, editable, and versionable.

Personal learning state should be stored in SQLite so long-term usage can accumulate:

- Progress
- Exercise attempts
- Code run history
- Error patterns
- Review state
- Future learning analytics

The first milestone should establish the storage boundaries and minimal schemas without overbuilding all analytics features.

## Visual Design Direction

The visual style is warm, restrained, and editorial:

- Warm cream light background: `#F5F4EE`
- Warm charcoal dark background: `#1F1E1D`
- Coral orange accent: `#D97757`
- Warm gray borders and muted text
- Low contrast hierarchy
- Small radii, generally 4 to 8 px
- Serif titles
- Segoe UI or similar interface text
- Cascadia Code or Consolas for code

Avoid:

- Pure white
- Pure black
- Cold blue as the primary accent
- High-saturation multi-color UI
- Glassy tech styling
- Toy-like beginner tutorial aesthetics

## Open Design And Codex Collaboration

The frontend should be easy for Open Design and Codex CLI to iterate on. To support this:

- Keep design tokens in source-controlled files.
- Keep UI copy and route structure readable.
- Keep backend contracts explicit.
- Avoid tightly coupling visual components to backend internals.
- Keep local project docs current as decisions change.

Codex desktop can continue to manage backend architecture, specs, plans, and integration. Open Design can focus on frontend UI explorations using the established app shell and contracts.

## Local Documentation Requirements

The repository should contain local context documents so future Codex threads can resume without relying on this conversation.

Required documents:

- `README.md`
- `docs/project-context.md`
- `docs/backlog/visualization-lenses.md`
- `docs/superpowers/specs/2026-07-06-python-learning-studio-design.md`

Deferred ideas should go into backlog documents instead of disappearing into chat history.

## Testing Strategy For Implementation

The implementation plan should include tests appropriate to the risk:

- Backend unit tests for parsing Python code into syntax structures.
- API contract tests for visualization payloads.
- Frontend component tests for rendering workbench panels where practical.
- Basic integration smoke test for backend startup and frontend API access.

The first tests should focus on the syntax parser and data contracts because those are the foundation for later visual lenses.

## Open Questions For Later

- Which editor component should be used in the React frontend.
- Which local API shape should be used between Tauri, React, and Python.
- How much Python execution should be allowed in the first runnable milestone.
- How bioinformatics content should be structured once the general learning framework is stable.
- Whether future AI tutor features should be local-only, API-backed, or optional.

These questions should be answered in the implementation planning phase or later specs, not forced into the initial design.

