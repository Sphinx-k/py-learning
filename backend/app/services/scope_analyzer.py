import ast
from typing import Literal

from app.schemas.visualization import (
    ParseError,
    ScopeBlock,
    ScopeResponse,
    ScopeSymbol,
    SourceSpan,
)


def analyze_scope_structure(source: str) -> ScopeResponse:
    module_scope = ScopeBlock(id="module", kind="module", name="module")

    try:
        module = ast.parse(source)
    except SyntaxError as exc:
        return ScopeResponse(
            scopes=[module_scope],
            errors=[
                ParseError(
                    message=exc.msg,
                    line=exc.lineno,
                    offset=exc.offset,
                )
            ],
        )

    analyzer = _ScopeVisitor(module_scope)
    analyzer.visit(module)
    return ScopeResponse(scopes=analyzer.scopes)


class _ScopeVisitor(ast.NodeVisitor):
    def __init__(self, module_scope: ScopeBlock):
        self.scopes: list[ScopeBlock] = [module_scope]
        self.scope_stack: list[ScopeBlock] = [module_scope]

    @property
    def current_scope(self) -> ScopeBlock:
        return self.scope_stack[-1]

    def visit_FunctionDef(self, node: ast.FunctionDef) -> None:
        function_scope = ScopeBlock(
            id=f"function.{node.name}",
            kind="function",
            name=node.name,
            span=_span_for(node),
        )
        self.scopes.append(function_scope)
        self.scope_stack.append(function_scope)

        for argument in _iter_arguments(node.args):
            function_scope.symbols.append(
                ScopeSymbol(
                    name=argument.arg,
                    role="parameter",
                    span=_span_for(argument),
                )
            )

        for statement in node.body:
            self.visit(statement)

        self.scope_stack.pop()

    def visit_AsyncFunctionDef(self, node: ast.AsyncFunctionDef) -> None:
        self.visit_FunctionDef(node)

    def visit_Import(self, node: ast.Import) -> None:
        for alias in node.names:
            name = alias.asname or alias.name.split(".")[0]
            self.current_scope.symbols.append(
                ScopeSymbol(
                    name=name,
                    role="import",
                    span=_span_for(node),
                    detail=alias.name,
                )
            )

    def visit_ImportFrom(self, node: ast.ImportFrom) -> None:
        module_name = node.module or ""
        for alias in node.names:
            name = alias.asname or alias.name
            detail = f"{module_name}.{alias.name}" if module_name else alias.name
            self.current_scope.symbols.append(
                ScopeSymbol(
                    name=name,
                    role="import",
                    span=_span_for(node),
                    detail=detail,
                )
            )

    def visit_Assign(self, node: ast.Assign) -> None:
        for target in node.targets:
            self._record_assignment_targets(target, "assignment")
        self.visit(node.value)

    def visit_AnnAssign(self, node: ast.AnnAssign) -> None:
        self._record_assignment_targets(node.target, "assignment")
        if node.value is not None:
            self.visit(node.value)

    def visit_AugAssign(self, node: ast.AugAssign) -> None:
        self._record_assignment_targets(node.target, "assignment")
        self.visit(node.value)

    def visit_For(self, node: ast.For) -> None:
        self._record_assignment_targets(node.target, "loop_variable")
        self.visit(node.iter)
        for statement in node.body:
            self.visit(statement)
        for statement in node.orelse:
            self.visit(statement)

    def visit_Name(self, node: ast.Name) -> None:
        if isinstance(node.ctx, ast.Load):
            self.current_scope.symbols.append(
                ScopeSymbol(name=node.id, role="reference", span=_span_for(node))
            )

    def _record_assignment_targets(
        self,
        target: ast.AST,
        role: Literal["assignment", "loop_variable"],
    ) -> None:
        for name_node in _iter_target_names(target):
            self.current_scope.symbols.append(
                ScopeSymbol(
                    name=name_node.id,
                    role=role,
                    span=_span_for(name_node),
                )
            )


def _iter_arguments(arguments: ast.arguments) -> list[ast.arg]:
    items = [
        *arguments.posonlyargs,
        *arguments.args,
        *arguments.kwonlyargs,
    ]
    if arguments.vararg is not None:
        items.append(arguments.vararg)
    if arguments.kwarg is not None:
        items.append(arguments.kwarg)
    return items


def _iter_target_names(target: ast.AST) -> list[ast.Name]:
    if isinstance(target, ast.Name):
        return [target]
    if isinstance(target, (ast.Tuple, ast.List)):
        names: list[ast.Name] = []
        for element in target.elts:
            names.extend(_iter_target_names(element))
        return names
    return []


def _span_for(node: ast.AST) -> SourceSpan | None:
    if not hasattr(node, "lineno"):
        return None

    return SourceSpan(
        start_line=getattr(node, "lineno"),
        start_col=getattr(node, "col_offset", 0),
        end_line=getattr(node, "end_lineno", getattr(node, "lineno")),
        end_col=getattr(node, "end_col_offset", getattr(node, "col_offset", 0)),
    )
