from fastapi import APIRouter

from app.schemas.visualization import SyntaxTreeRequest, SyntaxTreeResponse
from app.services.syntax_parser import parse_syntax_structure

router = APIRouter(prefix="/api/visualizations", tags=["visualizations"])


@router.post("/syntax-structure", response_model=SyntaxTreeResponse)
def syntax_structure(request: SyntaxTreeRequest) -> SyntaxTreeResponse:
    return parse_syntax_structure(request.source)
