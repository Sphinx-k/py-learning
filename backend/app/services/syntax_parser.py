import ast

from app.schemas.visualization import (
    ParseError,
    SourceSpan,
    SyntaxNode,
    SyntaxTreeResponse,
)


FRIENDLY_LABELS = {
    "Module": "module",
    "FunctionDef": "function",
    "AsyncFunctionDef": "async function",
    "arguments": "arguments",
    "arg": "argument",
    "Assign": "assignment",
    "AnnAssign": "annotated assignment",
    "Return": "return",
    "For": "for loop",
    "While": "while loop",
    "If": "if statement",
    "Call": "function call",
    "Import": "import",
    "ImportFrom": "import from",
    "Expr": "expression",
    "Name": "name",
    "Constant": "constant",
}


def parse_syntax_structure(source: str) -> SyntaxTreeResponse:
    try:
        module = ast.parse(source)
    except SyntaxError as exc:
        return SyntaxTreeResponse(
            root=SyntaxNode(id="module", kind="Module", label="module"),
            errors=[
                ParseError(
                    message=exc.msg,
                    line=exc.lineno,
                    offset=exc.offset,
                )
            ],
        )

    return SyntaxTreeResponse(root=_node_to_syntax_node(module, "module"))


def _node_to_syntax_node(node: ast.AST, node_id: str) -> SyntaxNode:
    kind = type(node).__name__
    children = (
        _control_flow_children(node, node_id)
        if isinstance(node, (ast.For, ast.While, ast.If))
        else _collect_display_children(node, node_id)
    )

    return SyntaxNode(
        id=node_id,
        kind=kind,
        label=_label_for(node),
        detail=_detail_for(node),
        span=_span_for(node),
        children=children,
    )


def _control_flow_children(node: ast.For | ast.While | ast.If, node_id: str) -> list[SyntaxNode]:
    children: list[SyntaxNode] = []

    if isinstance(node, (ast.If, ast.While)):
        condition_id = f"{node_id}.condition"
        children.append(
            SyntaxNode(
                id=condition_id,
                kind="Condition",
                label="condition",
                detail=ast.unparse(node.test),
                span=_span_for(node.test),
                children=_collect_expression_children(node.test, condition_id),
            )
        )

    if isinstance(node, ast.For):
        iterator_children = _collect_expression_children(node.iter, f"{node_id}.iterator")
        if iterator_children:
            children.append(
                SyntaxNode(
                    id=f"{node_id}.iterator",
                    kind="Iterator",
                    label="iterator",
                    detail=ast.unparse(node.iter),
                    span=_span_for(node.iter),
                    children=iterator_children,
                )
            )

    body_children = _collect_statement_children(node.body, f"{node_id}.body")
    if body_children:
        children.append(
            SyntaxNode(
                id=f"{node_id}.body",
                kind="Body",
                label="body",
                children=body_children,
            )
        )

    if node.orelse:
        children.append(
            SyntaxNode(
                id=f"{node_id}.else",
                kind="Else",
                label="else",
                children=_collect_statement_children(node.orelse, f"{node_id}.else"),
            )
        )

    return children


def _collect_expression_children(node: ast.AST, parent_id: str) -> list[SyntaxNode]:
    if _should_include(node):
        return [_node_to_syntax_node(node, f"{parent_id}.0")]
    return _collect_display_children(node, parent_id)


def _collect_statement_children(nodes: list[ast.stmt], parent_id: str) -> list[SyntaxNode]:
    children: list[SyntaxNode] = []

    for index, child in enumerate(nodes):
        child_id = f"{parent_id}.{index}"
        if _should_include(child):
            children.append(_node_to_syntax_node(child, child_id))
            continue
        children.extend(_collect_display_children(child, child_id))

    return children


def _collect_display_children(node: ast.AST, node_id: str) -> list[SyntaxNode]:
    children: list[SyntaxNode] = []

    for index, child in enumerate(ast.iter_child_nodes(node)):
        child_id = f"{node_id}.{index}"
        if _should_include(child):
            children.append(_node_to_syntax_node(child, child_id))
            continue
        children.extend(_collect_display_children(child, child_id))

    return children


def _should_include(node: ast.AST) -> bool:
    return isinstance(
        node,
        (
            ast.Module,
            ast.FunctionDef,
            ast.AsyncFunctionDef,
            ast.arguments,
            ast.arg,
            ast.Assign,
            ast.AnnAssign,
            ast.Return,
            ast.For,
            ast.While,
            ast.If,
            ast.Call,
            ast.Import,
            ast.ImportFrom,
            ast.Expr,
        ),
    )


def _label_for(node: ast.AST) -> str:
    kind = type(node).__name__
    base = FRIENDLY_LABELS.get(kind, kind)

    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
        return f"{base} {node.name}"
    if isinstance(node, ast.arg):
        return f"argument {node.arg}"
    if isinstance(node, ast.Import):
        names = ", ".join(alias.name for alias in node.names)
        return f"import {names}"
    if isinstance(node, ast.ImportFrom):
        names = ", ".join(alias.name for alias in node.names)
        module = node.module or ""
        return f"from {module} import {names}"
    return base


def _detail_for(node: ast.AST) -> str | None:
    if isinstance(node, ast.Assign):
        return " = ".join(ast.unparse(target) for target in node.targets)
    if isinstance(node, ast.AnnAssign):
        return ast.unparse(node.target)
    if isinstance(node, ast.For):
        return f"{ast.unparse(node.target)} in {ast.unparse(node.iter)}"
    if isinstance(node, ast.While):
        return ast.unparse(node.test)
    if isinstance(node, ast.If):
        return ast.unparse(node.test)
    if isinstance(node, ast.Return) and node.value is not None:
        return ast.unparse(node.value)
    if isinstance(node, ast.Call):
        return ast.unparse(node.func)
    if isinstance(node, ast.Expr):
        return ast.unparse(node.value)
    return None


def _span_for(node: ast.AST) -> SourceSpan | None:
    if not hasattr(node, "lineno"):
        return None

    return SourceSpan(
        start_line=getattr(node, "lineno"),
        start_col=getattr(node, "col_offset", 0),
        end_line=getattr(node, "end_lineno", getattr(node, "lineno")),
        end_col=getattr(node, "end_col_offset", getattr(node, "col_offset", 0)),
    )
