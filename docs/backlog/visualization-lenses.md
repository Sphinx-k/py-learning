# Visualization Lenses Backlog

The right-side visualization panel is a switchable lens container. Each lens explains the current code from a different angle. The MVP should implement only the syntax structure lens, but the architecture should allow new lenses to be added later.

## MVP Lens

### Syntax Structure Lens

Purpose:

Show what the code is made of.

Examples:

- Function definitions
- Parameters
- Assignments
- Calls
- Expressions
- Loops
- Conditionals
- Imports
- Return statements

Why first:

- It can be powered by Python AST parsing.
- It does not require executing user code.
- It helps beginners see the skeleton of Python programs.
- It creates a stable foundation for later lenses.

Early behavior:

- Parse current editor content.
- Return a structured tree or outline.
- Highlight the node related to the editor cursor or selected line when possible.
- Show friendly labels instead of raw AST class names where useful.

## Deferred Lenses

### Scope and Variables Lens

Purpose:

Show where variables live, when they are created, and what can access them.

Possible features:

- Global scope vs function scope
- Local variables inside a function
- Function parameters
- Variable lifetime
- Mutable object references
- Shadowing and name conflicts

Value:

This directly addresses common beginner confusion around why a variable is or is not available at a given point.

### Execution Flow Lens

Purpose:

Show how code runs over time.

Possible features:

- Current line during step execution
- Function call and return path
- Loop iterations
- Conditional branches
- Stack frames
- Simple timeline or storyboard

Value:

This makes the temporal nature of programs visible. It is likely one of the most powerful teaching lenses, but it depends on a safe and controlled execution system, so it should follow the initial architecture.

### Bioinformatics Data Flow Lens

Purpose:

Show how biological data moves through code and analysis steps.

Possible examples:

- FASTA sequence input to sequence statistics
- FASTQ reads to quality filtering
- Expression matrix to normalization and clustering
- Variant table to filtering and annotation
- Pipeline stages as data transformations

Value:

This can become a signature feature for the user's bioinformatics learning path. It should be introduced when the course system and Python execution foundation are stable enough to support domain-specific lessons.

## Future Lens Ideas

These ideas are not approved scope yet, but should remain available for later exploration:

- Error explanation lens: connects traceback lines to code structure and likely causes
- Module relationship lens: shows imports, files, packages, and dependency relationships
- Algorithm complexity lens: explains loops, nested loops, and rough time/space complexity
- Type and object lens: shows object types, methods, attributes, and class relationships
- Test lens: shows how tests exercise functions and branches
- Refactor lens: suggests extracting functions, renaming variables, or simplifying structure

