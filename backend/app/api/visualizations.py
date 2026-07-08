from fastapi import APIRouter

from app.schemas.visualization import (
    ExecutionFlowResponse,
    ScopeResponse,
    SyntaxTreeRequest,
    SyntaxTreeResponse,
)
from app.services.execution_flow_analyzer import analyze_execution_flow
from app.services.scope_analyzer import analyze_scope_structure
from app.services.syntax_parser import parse_syntax_structure

router = APIRouter(prefix="/api/visualizations", tags=["visualizations"])


@router.post("/syntax-structure", response_model=SyntaxTreeResponse)
def syntax_structure(request: SyntaxTreeRequest) -> SyntaxTreeResponse:
    return parse_syntax_structure(request.source)


@router.post("/scope", response_model=ScopeResponse)
def scope(request: SyntaxTreeRequest) -> ScopeResponse:
    return analyze_scope_structure(request.source)


@router.post("/execution-flow", response_model=ExecutionFlowResponse)
def execution_flow(request: SyntaxTreeRequest) -> ExecutionFlowResponse:
    return analyze_execution_flow(request.source)
