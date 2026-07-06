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
