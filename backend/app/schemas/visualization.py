from typing import Literal

from pydantic import BaseModel, Field


class SourceSpan(BaseModel):
    start_line: int = Field(ge=1)
    start_col: int = Field(ge=0)
    end_line: int = Field(ge=1)
    end_col: int = Field(ge=0)


class SyntaxNode(BaseModel):
    id: str
    kind: str
    label: str
    detail: str | None = None
    span: SourceSpan | None = None
    children: list["SyntaxNode"] = Field(default_factory=list)


class ParseError(BaseModel):
    message: str
    line: int | None = None
    offset: int | None = None


class SyntaxTreeRequest(BaseModel):
    source: str


class SyntaxTreeResponse(BaseModel):
    lens: Literal["syntax-structure"] = "syntax-structure"
    root: SyntaxNode
    errors: list[ParseError] = Field(default_factory=list)


class ScopeSymbol(BaseModel):
    name: str
    role: Literal["parameter", "assignment", "import", "loop_variable", "reference"]
    span: SourceSpan | None = None
    detail: str | None = None


class ScopeBlock(BaseModel):
    id: str
    kind: Literal["module", "function"]
    name: str
    span: SourceSpan | None = None
    symbols: list[ScopeSymbol] = Field(default_factory=list)


class ScopeResponse(BaseModel):
    lens: Literal["scope"] = "scope"
    scopes: list[ScopeBlock]
    errors: list[ParseError] = Field(default_factory=list)


class ExecutionFlowStep(BaseModel):
    id: str
    order: int = Field(ge=1)
    kind: Literal[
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
    label: str
    detail: str | None = None
    depth: int = Field(ge=0)
    span: SourceSpan | None = None


class ExecutionFlowResponse(BaseModel):
    lens: Literal["execution-flow"] = "execution-flow"
    steps: list[ExecutionFlowStep] = Field(default_factory=list)
    errors: list[ParseError] = Field(default_factory=list)
