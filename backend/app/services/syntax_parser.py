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
    children = _collect_display_children(node, node_id)

    return SyntaxNode(
        id=node_id,
        kind=kind,
        label=_label_for(node),
        detail=_detail_for(node),
        span=_span_for(node),
        children=children,
    )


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
