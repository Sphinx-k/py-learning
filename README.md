# Python Learning Studio

Python Learning Studio is a personal Windows application for learning Python from absolute beginner level to advanced expert practice, with a long-term path toward bioinformatics specialization.

This project is intentionally personal. The primary user is the project owner: a bioinformatics student who wants a calm, professional, highly visual Python learning environment that can keep evolving through future Codex and Open Design sessions.

## Current Direction

- Desktop shell: Tauri
- Frontend: React + TypeScript
- Backend: local Python service started automatically by the desktop app
- Storage: Markdown/JSON for learning content, SQLite for personal learning data
- First workspace layout: three-column professional workbench
- First visualization target: syntax structure lens
- Visual style: warm, restrained, editorial, warm gray base, coral orange accent

## Product Shape

The first product shape is a VS Code-like learning workbench:

- Left column: course path, chapters, exercises, and personal learning navigation
- Center column: code editor, run controls, and execution output
- Right column: switchable visualization lens panel

The right panel is not a single chart. It is a container for multiple code-understanding lenses. The MVP implements the syntax structure lens first, while other lenses stay in the backlog.

## MVP Scope

The first milestone should build the application framework, not the full learning universe.

Included:

- Tauri + React + TypeScript frontend shell
- Automatically managed local Python backend
- Clear frontend/backend contract for future UI work
- Warm editorial design tokens
- Three-column workbench route
- Course/content data model placeholder
- SQLite-backed personal data foundation
- Syntax structure visualization interface
- Local documentation that future Codex threads can read

Deferred:

- Full Python curriculum
- Deep interactive execution tracing
- Variable/scope visualization
- Bioinformatics pipeline visualization
- AI tutor behavior
- Production installer polish

## Design Documents

Start future work by reading these files:

- `docs/project-context.md`
- `docs/backlog/visualization-lenses.md`
- `docs/superpowers/specs/2026-07-06-python-learning-studio-design.md`

## Collaboration Notes

The frontend should remain friendly to Open Design and Codex CLI iteration. The backend and project architecture are managed from Codex desktop. Shared contracts, design tokens, and local docs should be kept in the repository so future sessions can resume without relying on one chat window.

