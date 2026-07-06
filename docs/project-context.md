# Project Context

## User

The user is the project owner. They want a personal Windows application for learning Python from zero foundation to expert-level practice, eventually branching into self-directed specialization areas. The user is also a bioinformatics student, so the software should eventually include bioinformatics-specific learning paths, examples, data workflows, and visualization tools.

The software does not need to optimize for a broad market. It should optimize for one person's long-term learning, taste, and iteration speed.

## Product Intent

The product should make Python learning feel professional, alive, and inspectable. It should avoid the common problem where programming tutorials become passive reading plus a plain code box. The user should be able to write code inside the app and see meaningful structure around that code.

The application should feel closer to a calm personal studio than a gamified beginner toy. The guiding image is:

- Professional and clean like VS Code
- Warmer and more editorial than a typical developer tool
- Focused on learning and understanding, not only editing files
- Visual enough to show code relationships clearly

## Approved Technical Direction

The approved stack is:

- Tauri desktop shell for Windows
- React + TypeScript frontend
- Local Python backend service
- Python backend starts automatically when the app starts
- Markdown/JSON for course and reference content
- SQLite for long-term personal learning data

This stack was chosen because it preserves strong frontend iteration for Open Design and Codex CLI work while keeping Python-native code execution and analysis in the backend.

## Collaboration Model

Codex desktop is responsible for backend design, architecture, contracts, project documentation, and integration. Open Design can call Codex CLI to iterate on frontend UI. To support that split:

- Frontend design tokens should live in versioned source files.
- Backend APIs should be documented with stable contracts.
- Course schemas and visualization payloads should be explicit JSON-compatible models.
- Docs should explain decisions so future sessions can resume from local files.

## Approved Workbench Direction

The approved first workspace is a three-column workbench:

- Left: course path, chapters, exercises, and learning navigation
- Center: code editor, run controls, output, and primary coding workflow
- Right: switchable visualization lens panel

This layout was selected because it preserves a professional IDE-like center while giving learning content and visual explanation dedicated space.

## Visualization Direction

The right-side visualization panel should be a lens container. A lens is one way of understanding code.

The MVP lens is the syntax structure lens. It should show the structure of the current Python code, such as functions, parameters, assignments, loops, conditionals, calls, expressions, and return statements.

Deferred lenses remain important and should be kept in the backlog:

- Scope and variables lens
- Execution flow lens
- Bioinformatics data flow lens
- Future lenses invented later

## Visual Style

The visual identity is warm, restrained, and editorial:

- Light background: cream paper `#F5F4EE`
- Dark background: warm charcoal `#1F1E1D`
- Single accent: coral orange `#D97757`
- Avoid pure white, pure black, cold blue, and high-saturation multi-color palettes
- Use warm gray borders, subtle shadows, small radii, and restrained hierarchy
- Use serif titles, Segoe UI-like interface text, and Cascadia Code or Consolas for code

Design keywords:

- Warm
- Soft
- Paper-like
- Professional
- Editorial
- Personal studio
- Human tool, not cold tech product

## First Milestone Philosophy

The first milestone should build the foundation rather than overfill the product:

- Establish project structure
- Establish development workflows
- Establish frontend/backend boundaries
- Establish local data foundations
- Establish the workbench shell
- Establish the visualization lens interface
- Implement only the first syntax structure lens

Do not attempt to build the full curriculum, all visualizations, or advanced bioinformatics workflows in the first implementation pass.

