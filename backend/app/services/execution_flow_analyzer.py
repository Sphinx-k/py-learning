import ast
from typing import Literal

from app.schemas.visualization import (
    ExecutionFlowResponse,
    ExecutionFlowStep,
    ParseError,
    SourceSpan,
)

ExecutionFlowStepKind = Literal[
    "function",
    "assignment",
    "branch",
    "loop",
    "return",
    "call",
    "context",
    "exception",
    "import",
    "loop_control",
    "match",
    "case",
    "raise",
    "expression",
]


def analyze_execution_flow(source: str) -> ExecutionFlowResponse:
    try:
        module = ast.parse(source)
    except SyntaxError as exc:
        return ExecutionFlowResponse(
            steps=[],
            errors=[
                ParseError(
                    message=exc.msg,
                    line=exc.lineno,
                    offset=exc.offset,
                )
            ],
        )

    collector = _FlowCollector()
    collector.collect_statements(module.body, depth=0)
    return ExecutionFlowResponse(steps=collector.steps)


class _FlowCollector:
    def __init__(self):
        self.steps: list[ExecutionFlowStep] = []

    def collect_statements(self, statements: list[ast.stmt], depth: int) -> None:
        for statement in statements:
            self.collect_statement(statement, depth)

    def collect_statement(self, statement: ast.stmt, depth: int) -> None:
        if isinstance(statement, (ast.FunctionDef, ast.AsyncFunctionDef)):
            self._append_step(
                "function",
                f"define function {statement.name}",
                depth,
                statement,
                detail=_function_signature(statement),
            )
            self.collect_statements(statement.body, depth + 1)
            return

        if isinstance(statement, ast.Assign):
            self._append_step(
                "assignment",
                f"assign {_targets_label(statement.targets)}",
                depth,
                statement,
                detail=ast.unparse(statement.value),
            )
            return

        if isinstance(statement, ast.AnnAssign):
            self._append_step(
                "assignment",
                f"assign {ast.unparse(statement.target)}",
                depth,
                statement,
                detail=ast.unparse(statement.value) if statement.value is not None else None,
            )
            return

        if isinstance(statement, ast.AugAssign):
            self._append_step(
                "assignment",
                f"update {ast.unparse(statement.target)}",
                depth,
                statement,
                detail=ast.unparse(statement.value),
            )
            return

        if isinstance(statement, ast.If):
            self._append_step("branch", f"if {ast.unparse(statement.test)}", depth, statement)
            self.collect_statements(statement.body, depth + 1)
            self.collect_statements(statement.orelse, depth + 1)
            return

        if isinstance(statement, ast.For):
            self._append_step(
                "loop",
                f"for {ast.unparse(statement.target)} in {ast.unparse(statement.iter)}",
                depth,
                statement,
            )
            self.collect_statements(statement.body, depth + 1)
            self.collect_statements(statement.orelse, depth + 1)
            return

        if isinstance(statement, ast.While):
            self._append_step("loop", f"while {ast.unparse(statement.test)}", depth, statement)
            self.collect_statements(statement.body, depth + 1)
            self.collect_statements(statement.orelse, depth + 1)
            return

        if isinstance(statement, ast.With):
            self._append_step("context", f"with {_with_items_label(statement.items)}", depth, statement)
            self.collect_statements(statement.body, depth + 1)
            return

        if isinstance(statement, ast.AsyncWith):
            self._append_step(
                "context",
                f"async with {_with_items_label(statement.items)}",
                depth,
                statement,
            )
            self.collect_statements(statement.body, depth + 1)
            return

        if isinstance(statement, ast.Try):
            self._append_step("exception", "try", depth, statement)
            self.collect_statements(statement.body, depth + 1)
            for handler in statement.handlers:
                self._append_step(
                    "exception",
                    f"except {_handler_label(handler)}",
                    depth,
                    handler,
                    detail=_handler_label(handler),
                )
                self.collect_statements(handler.body, depth + 1)
            if statement.orelse:
                self._append_step("exception", "else", depth, statement.orelse[0])
                self.collect_statements(statement.orelse, depth + 1)
            if statement.finalbody:
                self._append_step("exception", "finally", depth, statement.finalbody[0])
                self.collect_statements(statement.finalbody, depth + 1)
            return

        if isinstance(statement, ast.Match):
            subject = ast.unparse(statement.subject)
            self._append_step("match", f"match {subject}", depth, statement, detail=subject)
            for case in statement.cases:
                self._append_case_step(case, depth + 1)
                self.collect_statements(case.body, depth + 2)
            return

        if isinstance(statement, ast.Return):
            label = "return"
            if statement.value is not None:
                label = f"return {ast.unparse(statement.value)}"
            self._append_step("return", label, depth, statement)
            return

        if isinstance(statement, ast.Raise):
            detail = ast.unparse(statement.exc) if statement.exc is not None else None
            label = "raise" if detail is None else f"raise {detail}"
            self._append_step("raise", label, depth, statement, detail=detail)
            return

        if isinstance(statement, ast.Break):
            self._append_step("loop_control", "break", depth, statement)
            return

        if isinstance(statement, ast.Continue):
            self._append_step("loop_control", "continue", depth, statement)
            return

        if isinstance(statement, (ast.Import, ast.ImportFrom)):
            self._append_step("import", _import_label(statement), depth, statement)
            return

        if isinstance(statement, ast.Expr) and isinstance(statement.value, ast.Call):
            self._append_step(
                "call",
                f"call {ast.unparse(statement.value.func)}",
                depth,
                statement,
                detail=ast.unparse(statement.value),
            )
            return

        if isinstance(statement, ast.Expr):
            self._append_step(
                "expression",
                ast.unparse(statement.value),
                depth,
                statement,
            )

    def _append_step(
        self,
        kind: ExecutionFlowStepKind,
        label: str,
        depth: int,
        node: ast.AST,
        detail: str | None = None,
    ) -> None:
        index = len(self.steps)
        self.steps.append(
            ExecutionFlowStep(
                id=f"step.{index}",
                order=index + 1,
                kind=kind,
                label=label,
                detail=detail,
                depth=depth,
                span=_span_for(node),
            )
        )

    def _append_case_step(self, case: ast.match_case, depth: int) -> None:
        pattern = ast.unparse(case.pattern)
        guard = f" if {ast.unparse(case.guard)}" if case.guard is not None else ""
        index = len(self.steps)
        self.steps.append(
            ExecutionFlowStep(
                id=f"step.{index}",
                order=index + 1,
                kind="case",
                label=f"case {pattern}{guard}",
                detail=f"{pattern}{guard}",
                depth=depth,
                span=_span_for(case.body[0]) if case.body else None,
            )
        )

def _function_signature(node: ast.FunctionDef | ast.AsyncFunctionDef) -> str:
    args = [argument.arg for argument in node.args.posonlyargs]
    args.extend(argument.arg for argument in node.args.args)
    if node.args.vararg is not None:
        args.append(f"*{node.args.vararg.arg}")
    args.extend(argument.arg for argument in node.args.kwonlyargs)
    if node.args.kwarg is not None:
        args.append(f"**{node.args.kwarg.arg}")
    return f"{node.name}({', '.join(args)})"


def _targets_label(targets: list[ast.expr]) -> str:
    return ", ".join(ast.unparse(target) for target in targets)


def _with_items_label(items: list[ast.withitem]) -> str:
    labels: list[str] = []
    for item in items:
        label = ast.unparse(item.context_expr)
        if item.optional_vars is not None:
            label = f"{label} as {ast.unparse(item.optional_vars)}"
        labels.append(label)
    return ", ".join(labels)


def _handler_label(handler: ast.ExceptHandler) -> str:
    if handler.type is None:
        return "Exception"
    label = ast.unparse(handler.type)
    if handler.name is not None:
        label = f"{label} as {handler.name}"
    return label


def _import_label(node: ast.Import | ast.ImportFrom) -> str:
    if isinstance(node, ast.Import):
        return "import " + ", ".join(alias.name for alias in node.names)

    names = ", ".join(alias.name for alias in node.names)
    module = node.module or ""
    return f"from {module} import {names}"


def _span_for(node: ast.AST) -> SourceSpan | None:
    if not hasattr(node, "lineno"):
        return None

    return SourceSpan(
        start_line=getattr(node, "lineno"),
        start_col=getattr(node, "col_offset", 0),
        end_line=getattr(node, "end_lineno", getattr(node, "lineno")),
        end_col=getattr(node, "end_col_offset", getattr(node, "col_offset", 0)),
    )
